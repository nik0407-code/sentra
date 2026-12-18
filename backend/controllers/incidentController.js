const path = require("path");
const mongoose = require("mongoose");
const Incident = require("../models/Incident");
const { Counter } = require("../models/Incident");
const StaffIncident = require("../models/StaffIncident");
const User = require("../models/User");
const {
    classifyIncidentAttachment,
    cleanupIncidentFiles,
} = require("../middleware/uploadMiddleware");

const ALLOWED_CATEGORIES = Incident.schema.path("category").enumValues;
const ALLOWED_PRIORITIES = Incident.schema.path("priority").enumValues;

const formatReferenceId = (year, seq) =>
    `SN-${year}-${String(seq).padStart(6, "0")}`;

const extractSeqForYear = (referenceId, prefixRegex) => {
    if (!referenceId) return 0;
    const match = String(referenceId).match(prefixRegex);
    return match ? parseInt(match[1], 10) || 0 : 0;
};

/**
 * Atomically generate a globally unique readable reference ID (e.g., SN-2026-000001)
 * using one shared Counter across both Incident (incidents) and StaffIncident (staffincidents).
 */
const generateReferenceId = async (dateInput = new Date()) => {
    const date = new Date(dateInput);
    const year = Number.isNaN(date.getTime())
        ? new Date().getFullYear()
        : date.getFullYear();
    const counterId = `incident_${year}`;

    const existingCounter = await Counter.findById(counterId);
    if (!existingCounter) {
        const prefixRegex = new RegExp(`^SN-${year}-(\\d+)$`);
        const [latestStudent, latestStaff] = await Promise.all([
            Incident.findOne({ referenceId: prefixRegex })
                .sort({ referenceId: -1 })
                .select("referenceId"),
            StaffIncident.findOne({ referenceId: prefixRegex })
                .sort({ referenceId: -1 })
                .select("referenceId"),
        ]);

        const startSeq = Math.max(
            extractSeqForYear(latestStudent?.referenceId, prefixRegex),
            extractSeqForYear(latestStaff?.referenceId, prefixRegex)
        );

        await Counter.updateOne(
            { _id: counterId },
            { $setOnInsert: { seq: startSeq } },
            { upsert: true }
        );
    }

    const updated = await Counter.findByIdAndUpdate(
        counterId,
        { $inc: { seq: 1 } },
        { returnDocument: "after", upsert: true }
    );

    return formatReferenceId(year, updated.seq);
};

/**
 * Ensure a generated referenceId does not already exist in the sibling collection,
 * and retry safely if a collision occurs.
 */
const reserveUniqueReferenceId = async (dateInput = new Date()) => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
        const candidate = await generateReferenceId(dateInput);
        const [inStudent, inStaff] = await Promise.all([
            Incident.exists({ referenceId: candidate }),
            StaffIncident.exists({ referenceId: candidate }),
        ]);
        if (!inStudent && !inStaff) {
            return candidate;
        }
    }
    throw new Error("Unable to allocate a unique incident reference ID");
};

/**
 * Backfill missing referenceIds in both collections and safely migrate any
 * verified Staff-reported legacy documents from `incidents` to `staffincidents`.
 */
const backfillAndMigrateStaffIncidents = async () => {
    // 1. Backfill missing referenceIds in Student incidents
    const missingStudentRefs = await Incident.find({
        $or: [
            { referenceId: { $exists: false } },
            { referenceId: null },
            { referenceId: "" },
        ],
    })
        .sort({ createdAt: 1 })
        .select("_id createdAt");

    for (const doc of missingStudentRefs) {
        const refId = await reserveUniqueReferenceId(doc.createdAt || new Date());
        await Incident.updateOne(
            {
                _id: doc._id,
                $or: [
                    { referenceId: { $exists: false } },
                    { referenceId: null },
                    { referenceId: "" },
                ],
            },
            { $set: { referenceId: refId } }
        );
    }

    // 2. Backfill missing referenceIds in Staff incidents
    const missingStaffRefs = await StaffIncident.find({
        $or: [
            { referenceId: { $exists: false } },
            { referenceId: null },
            { referenceId: "" },
        ],
    })
        .sort({ createdAt: 1 })
        .select("_id createdAt");

    for (const doc of missingStaffRefs) {
        const refId = await reserveUniqueReferenceId(doc.createdAt || new Date());
        await StaffIncident.updateOne(
            {
                _id: doc._id,
                $or: [
                    { referenceId: { $exists: false } },
                    { referenceId: null },
                    { referenceId: "" },
                ],
            },
            { $set: { referenceId: refId } }
        );
    }

    // 3. Safely & idempotently migrate verified legacy Staff reports from `incidents` -> `staffincidents`
    const verifiedStaffUsers = await User.find({ role: "staff" }).select("_id");
    const staffIds = verifiedStaffUsers.map((u) => u._id);

    let migratedCount = 0;
    if (staffIds.length > 0) {
        const legacyStaffDocs = await Incident.find({
            reportedBy: { $in: staffIds },
        }).lean();

        for (const doc of legacyStaffDocs) {
            const alreadyMoved = await StaffIncident.findById(doc._id).select("_id");
            if (!alreadyMoved) {
                const payload = {
                    _id: doc._id,
                    referenceId:
                        doc.referenceId ||
                        (await reserveUniqueReferenceId(doc.createdAt || new Date())),
                    title: doc.title,
                    description: doc.description,
                    category: doc.category,
                    location: doc.location,
                    incidentDate: doc.incidentDate,
                    reportedBy: doc.reportedBy,
                    reporterRole: "staff",
                    priority: doc.priority || "Medium",
                    isAnonymous: Boolean(doc.isAnonymous),
                    attachments: Array.isArray(doc.attachments) ? doc.attachments : [],
                    status: doc.status || "Pending",
                    history: Array.isArray(doc.history) ? doc.history : [],
                    createdAt: doc.createdAt || new Date(),
                    updatedAt: doc.updatedAt || new Date(),
                };

                await StaffIncident.collection.insertOne(payload);
            }

            // Verify record exists in staffincidents before removing old copy from incidents
            const verified = await StaffIncident.findById(doc._id).select("_id");
            if (verified) {
                await Incident.deleteOne({ _id: doc._id });
                migratedCount += 1;
            }
        }
    }

    return {
        backfilledStudentCount: missingStudentRefs.length,
        backfilledStaffCount: missingStaffRefs.length,
        migratedStaffIncidents: migratedCount,
    };
};

/**
 * Strip reporter identity from anonymous incidents for any viewer
 * other than the original reporter, including attachment metadata.
 */
const sanitizeIncidentForViewer = (incidentDoc, viewer, forcedRole = null) => {
    if (!incidentDoc) return incidentDoc;

    const incident =
        typeof incidentDoc.toObject === "function"
            ? incidentDoc.toObject()
            : { ...incidentDoc };

    // Fallback reference ID for legacy documents if not yet backfilled
    if (!incident.referenceId && incident._id) {
        const yr = incident.createdAt
            ? new Date(incident.createdAt).getFullYear()
            : new Date().getFullYear();
        incident.referenceId = `SN-${yr}-${String(incident._id).slice(-6).toUpperCase()}`;
    }

    if (forcedRole) {
        incident.reporterRole = forcedRole;
    } else if (!incident.reporterRole) {
        incident.reporterRole = incident.reportedBy?.role === "staff" ? "staff" : "student";
    }

    if (!incident.priority) {
        incident.priority = "Medium";
    }

    const viewerId = viewer?.userId ? String(viewer.userId) : "";
    const reporterId = incident.reportedBy?._id
        ? String(incident.reportedBy._id)
        : incident.reportedBy
            ? String(incident.reportedBy)
            : "";

    const isOriginalReporter = Boolean(viewerId && reporterId && viewerId === reporterId);

    // Strip internal Cloudinary publicId from API responses, and protect anonymous filenames
    if (Array.isArray(incident.attachments)) {
        incident.attachments = incident.attachments.map((att, idx) => {
            const ext = path.extname(att.originalName || "").toLowerCase();
            const fileExtension =
                att.fileExtension || ext.replace(".", "").toLowerCase();

            const safeAttachment = {
                _id: att._id,
                url: att.url,
                originalName: att.originalName,
                fileExtension,
                mimeType: att.mimeType,
                resourceType: att.resourceType,
                fileType: att.fileType,
                size: att.size,
                uploadedAt: att.uploadedAt,
            };

            if (incident.isAnonymous && !isOriginalReporter) {
                safeAttachment.originalName = `Evidence-${idx + 1}${ext}`;
            }

            return safeAttachment;
        });
    }

    if (!incident.isAnonymous) {
        return incident;
    }

    if (!isOriginalReporter) {
        incident.reportedBy = null;

        if (Array.isArray(incident.history)) {
            incident.history = incident.history.map((entry) => {
                const updatedById = entry?.updatedBy?._id
                    ? String(entry.updatedBy._id)
                    : entry?.updatedBy
                        ? String(entry.updatedBy)
                        : "";

                if (reporterId && updatedById === reporterId) {
                    return {
                        ...entry,
                        updatedBy: null,
                    };
                }
                return entry;
            });
        }
    }

    return incident;
};

const parseIsAnonymous = (value) => {
    if (value === undefined) return { valid: true, value: false };
    if (typeof value === "boolean") return { valid: true, value };
    if (typeof value === "string") {
        const lower = value.trim().toLowerCase();
        if (lower === "true") return { valid: true, value: true };
        if (lower === "false") return { valid: true, value: false };
    }
    return { valid: false, value: false };
};

const buildSearchFilter = (req) => {
    const clauses = [];
    const rawSearch = (req.query?.search || req.query?.referenceId || "").trim();
    if (rawSearch) {
        const escaped = rawSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        clauses.push({
            $or: [
                { referenceId: regex },
                { title: regex },
                { location: regex },
                { category: regex },
            ],
        });
    }

    if (req.query?.status) {
        clauses.push({ status: req.query.status });
    }

    if (req.query?.priority) {
        clauses.push({ priority: req.query.priority });
    }

    if (req.query?.category) {
        clauses.push({ category: req.query.category });
    }

    if (clauses.length === 0) return {};
    if (clauses.length === 1) return clauses[0];
    return { $and: clauses };
};

// ==================== CREATE INCIDENT (STUDENT -> incidents, STAFF -> staffincidents) ====================
const createIncident = async (req, res) => {
    const uploadedFiles = Array.isArray(req.files) ? req.files : [];

    try {
        if (req.user?.role !== "student" && req.user?.role !== "staff") {
            await cleanupIncidentFiles(uploadedFiles);
            return res.status(403).json({
                message: "Only Student and Staff accounts can submit incidents"
            });
        }

        const { title, description, category, location, incidentDate, priority, isAnonymous } =
            req.body || {};

        // Validate required fields
        if (
            typeof title !== "string" ||
            typeof description !== "string" ||
            typeof category !== "string" ||
            typeof location !== "string" ||
            !incidentDate ||
            !title.trim() ||
            !description.trim() ||
            !category.trim() ||
            !location.trim()
        ) {
            await cleanupIncidentFiles(uploadedFiles);
            return res.status(400).json({
                message: "All incident fields are required"
            });
        }

        if (!ALLOWED_CATEGORIES.includes(category.trim())) {
            await cleanupIncidentFiles(uploadedFiles);
            return res.status(400).json({
                message: "Invalid incident category"
            });
        }

        const resolvedPriority =
            typeof priority === "string" && priority.trim() ? priority.trim() : "Medium";
        if (!ALLOWED_PRIORITIES.includes(resolvedPriority)) {
            await cleanupIncidentFiles(uploadedFiles);
            return res.status(400).json({
                message: "Invalid incident priority"
            });
        }

        const parsedDate = new Date(incidentDate);
        if (Number.isNaN(parsedDate.getTime())) {
            await cleanupIncidentFiles(uploadedFiles);
            return res.status(400).json({
                message: "Invalid incident date"
            });
        }

        const anonCheck = parseIsAnonymous(isAnonymous);
        if (!anonCheck.valid) {
            await cleanupIncidentFiles(uploadedFiles);
            return res.status(400).json({
                message: "isAnonymous must be a boolean value"
            });
        }

        // Validate each uploaded attachment against per-type size and format limits
        const attachments = [];
        for (const file of uploadedFiles) {
            const rule = classifyIncidentAttachment(file);
            if (!rule) {
                await cleanupIncidentFiles(uploadedFiles);
                return res.status(400).json({
                    message:
                        "Unsupported attachment format. Allowed types: JPG, JPEG, PNG, WEBP, PDF, MP4, MP3.",
                });
            }

            if (file.size > rule.maxBytes) {
                await cleanupIncidentFiles(uploadedFiles);
                return res.status(400).json({
                    message: `File "${file.originalname}" exceeds the ${rule.maxLabel} limit for ${rule.fileType} files.`,
                });
            }

            const baseName = path.basename(
                file.originalname || `evidence.${rule.allowedFormats[0]}`
            );
            const ext = path
                .extname(baseName)
                .replace(".", "")
                .toLowerCase();

            const uploadedUrl = file.path || file.secure_url;
            const uploadedPublicId = file.filename || file.public_id;
            if (!uploadedUrl || !uploadedPublicId) {
                await cleanupIncidentFiles(uploadedFiles);
                return res.status(502).json({
                    message: "Cloudinary did not return complete attachment metadata.",
                });
            }

            attachments.push({
                url: uploadedUrl,
                publicId: uploadedPublicId,
                originalName: baseName,
                fileExtension: ext || rule.allowedFormats[0],
                mimeType: file.mimetype,
                resourceType: rule.resourceType,
                fileType: rule.fileType,
                size: file.size,
                uploadedAt: new Date(),
            });
        }

        // Route persistence strictly by authenticated backend role
        const isStaffReporter = req.user.role === "staff";
        const TargetModel = isStaffReporter ? StaffIncident : Incident;
        const reporterRole = isStaffReporter ? "staff" : "student";

        let incident = null;
        for (let attempt = 0; attempt < 3; attempt += 1) {
            const referenceId = await reserveUniqueReferenceId(new Date());
            try {
                incident = await TargetModel.create({
                    referenceId,
                    title: title.trim(),
                    description: description.trim(),
                    category: category.trim(),
                    priority: resolvedPriority,
                    location: location.trim(),
                    incidentDate: parsedDate,
                    reportedBy: req.user.userId,
                    reporterRole,
                    isAnonymous: anonCheck.value,
                    attachments,
                });
                break;
            } catch (createErr) {
                if (createErr?.code === 11000 && attempt < 2) {
                    continue;
                }
                throw createErr;
            }
        }

        const sanitized = sanitizeIncidentForViewer(incident, req.user, reporterRole);

        res.status(201).json({
            message: "Incident reported successfully",
            referenceId: sanitized.referenceId,
            incident: sanitized
        });

    } catch (error) {
        await cleanupIncidentFiles(uploadedFiles);

        const validationErrors = error?.errors
            ? Object.keys(error.errors).reduce((acc, key) => {
                  acc[key] = error.errors[key]?.message;
                  return acc;
              }, {})
            : undefined;

        console.error("Create Incident Error:", {
            name: error?.name,
            code: error?.code,
            httpCode: error?.http_code,
            message: error?.message,
            reporterRole: req.user?.role,
            fileCount: uploadedFiles.length,
            validationErrors,
            stack: error?.stack,
        });

        if (error?.name === "ValidationError") {
            const firstMessage =
                Object.values(error.errors || {})[0]?.message ||
                "Invalid incident data provided.";
            return res.status(400).json({
                message: `Validation error: ${firstMessage}`,
            });
        }

        if (error?.name === "CastError") {
            return res.status(400).json({
                message: "Invalid incident identifier or field format.",
            });
        }

        if (error?.code === 11000) {
            return res.status(409).json({
                message: "Duplicate incident reference ID conflict. Please retry.",
            });
        }

        if (error?.http_code >= 400) {
            return res.status(502).json({
                message: "Failed to process attachment upload in storage.",
            });
        }

        return res.status(500).json({
            message: "Failed to report incident due to an internal server error.",
        });
    }
};

// ==================== GET MY INCIDENTS (STUDENT -> incidents, STAFF -> staffincidents) ====================
const getMyIncidents = async (req, res) => {
    try {
        const searchFilter = buildSearchFilter(req);
        const query = {
            reportedBy: req.user.userId,
            ...searchFilter,
        };

        const isStaff = req.user.role === "staff";
        let queryBuilder = (isStaff ? StaffIncident : Incident).find(query);

        if (!isStaff) {
            queryBuilder = queryBuilder.populate("assignedTo", "name email role");
        }

        queryBuilder = queryBuilder.populate("history.updatedBy", "name email role");

        const incidents = await queryBuilder.sort({ createdAt: -1 });

        const sanitized = incidents.map((item) =>
            sanitizeIncidentForViewer(item, req.user, isStaff ? "staff" : "student")
        );

        res.status(200).json({
            message: "Incidents fetched successfully",
            incidents: sanitized
        });

    } catch (error) {
        console.error("Get My Incidents Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch incidents",
            error: error.message
        });
    }
};

// ==================== GET STUDENT INCIDENTS ONLY (ADMIN ONLY -> incidents) ====================
const getStudentIncidents = async (req, res) => {
    try {
        const searchFilter = buildSearchFilter(req);

        const incidents = await Incident.find(searchFilter)
            .populate("reportedBy", "name email role")
            .populate("assignedTo", "name email role")
            .populate("history.updatedBy", "name email role")
            .sort({ createdAt: -1 });

        const sanitized = incidents.map((item) =>
            sanitizeIncidentForViewer(item, req.user, "student")
        );

        res.status(200).json({
            message: "Student incidents fetched successfully",
            incidents: sanitized
        });
    } catch (error) {
        console.error("Get Student Incidents Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch student incidents",
            error: error.message
        });
    }
};

// ==================== GET STAFF INCIDENTS ONLY (ADMIN ONLY -> staffincidents) ====================
const getStaffIncidents = async (req, res) => {
    try {
        const searchFilter = buildSearchFilter(req);

        const incidents = await StaffIncident.find(searchFilter)
            .populate("reportedBy", "name email role")
            .populate("history.updatedBy", "name email role")
            .sort({ createdAt: -1 });

        const sanitized = incidents.map((item) =>
            sanitizeIncidentForViewer(item, req.user, "staff")
        );

        res.status(200).json({
            message: "Staff incidents fetched successfully",
            incidents: sanitized
        });
    } catch (error) {
        console.error("Get Staff Incidents Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch staff incidents",
            error: error.message
        });
    }
};

// ==================== GET ALL INCIDENTS (ADMIN ONLY -> incidents + staffincidents) ====================
const getAllIncidents = async (req, res) => {
    try {
        const searchFilter = buildSearchFilter(req);
        const reporterType = req.query?.reporterType;

        const [studentDocs, staffDocs] = await Promise.all([
            reporterType === "staff"
                ? Promise.resolve([])
                : Incident.find(searchFilter)
                      .populate("reportedBy", "name email role")
                      .populate("assignedTo", "name email role")
                      .populate("history.updatedBy", "name email role")
                      .sort({ createdAt: -1 }),
            reporterType === "student"
                ? Promise.resolve([])
                : StaffIncident.find(searchFilter)
                      .populate("reportedBy", "name email role")
                      .populate("history.updatedBy", "name email role")
                      .sort({ createdAt: -1 }),
        ]);

        const combined = [
            ...studentDocs.map((doc) =>
                sanitizeIncidentForViewer(doc, req.user, "student")
            ),
            ...staffDocs.map((doc) =>
                sanitizeIncidentForViewer(doc, req.user, "staff")
            ),
        ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        // Deduplicate defensively by _id
        const seen = new Set();
        const unique = combined.filter((item) => {
            const key = String(item._id);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

        res.status(200).json({
            message: "All incidents fetched successfully",
            incidents: unique
        });

    } catch (error) {
        console.error("Get All Incidents Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch incidents",
            error: error.message
        });
    }
};

// ==================== ASSIGN / REASSIGN STUDENT INCIDENT (ADMIN ONLY) ====================
const assignIncident = async (req, res) => {
    try {
        const { id } = req.params;
        const { staffId } = req.body;

        // Validate incident ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid incident ID"
            });
        }

        // Validate staff ID
        if (!staffId) {
            return res.status(400).json({
                message: "Staff ID is required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(staffId)) {
            return res.status(400).json({
                message: "Invalid staff ID"
            });
        }

        const incident = await Incident.findById(id);

        if (!incident) {
            const staffIncident = await StaffIncident.findById(id).select("_id");
            if (staffIncident) {
                return res.status(400).json({
                    message:
                        "Staff-reported incidents are resolved directly by administrators and cannot be assigned to staff members."
                });
            }

            return res.status(404).json({
                message: "Incident not found"
            });
        }

        const staff = await User.findById(staffId);

        if (!staff) {
            return res.status(404).json({
                message: "Staff member not found"
            });
        }

        if (staff.role !== "staff") {
            return res.status(400).json({
                message: "Selected user is not a staff member"
            });
        }

        incident.assignedTo = staffId;
        incident.status = "In Progress";

        incident.history.push({
            action: "Incident Assigned",
            remark: `Incident assigned to ${staff.name}`,
            updatedBy: req.user.userId
        });

        await incident.save();

        await incident.populate("reportedBy", "name email role");
        await incident.populate("assignedTo", "name email role");
        await incident.populate("history.updatedBy", "name email role");

        res.status(200).json({
            message: "Incident assigned successfully",
            incident: sanitizeIncidentForViewer(incident, req.user, "student")
        });

    } catch (error) {
        console.error("Assign Incident Error:", error.message);

        res.status(500).json({
            message: "Failed to assign incident",
            error: error.message
        });
    }
};

// ==================== GET ASSIGNED STUDENT INCIDENTS (STAFF ONLY) ====================
const getAssignedIncidents = async (req, res) => {
    try {
        const searchFilter = buildSearchFilter(req);
        const query = {
            assignedTo: req.user.userId,
            ...searchFilter,
        };

        // Only Student incidents from `incidents` can be assigned to Staff
        const incidents = await Incident.find(query)
            .populate("reportedBy", "name email role")
            .populate("assignedTo", "name email role")
            .populate("history.updatedBy", "name email role")
            .sort({ createdAt: -1 });

        const sanitized = incidents.map((item) =>
            sanitizeIncidentForViewer(item, req.user, "student")
        );

        res.status(200).json({
            message: "Assigned incidents fetched successfully",
            incidents: sanitized
        });

    } catch (error) {
        console.error("Get Assigned Incidents Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch assigned incidents",
            error: error.message
        });
    }
};

// ==================== UPDATE STATUS + REMARK ====================
const updateIncidentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, remark } = req.body;

        // Validate incident ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid incident ID"
            });
        }

        const allowedStatuses = [
            "Pending",
            "In Progress",
            "Resolved",
            "Rejected"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid status"
            });
        }

        if (!remark || remark.trim() === "") {
            return res.status(400).json({
                message: "Remark is required"
            });
        }

        let incident = await Incident.findById(id);
        let collectionRole = "student";

        if (!incident) {
            incident = await StaffIncident.findById(id);
            collectionRole = "staff";
        }

        if (!incident) {
            return res.status(404).json({
                message: "Incident not found"
            });
        }

        if (collectionRole === "staff") {
            // Staff-reported incidents can ONLY be updated/resolved by Admin
            if (req.user.role !== "admin") {
                return res.status(403).json({
                    message: "Only administrators can update staff-reported incidents"
                });
            }
        } else {
            // Student incidents: Staff can update only if assigned to them
            if (
                req.user.role === "staff" &&
                (
                    !incident.assignedTo ||
                    incident.assignedTo.toString() !== req.user.userId
                )
            ) {
                return res.status(403).json({
                    message: "You are not assigned to this incident"
                });
            }
        }

        incident.status = status;

        incident.history.push({
            action: `Status changed to ${status}`,
            remark: remark.trim(),
            updatedBy: req.user.userId
        });

        await incident.save();

        await incident.populate("reportedBy", "name email role");
        await incident.populate("history.updatedBy", "name email role");
        if (collectionRole === "student") {
            await incident.populate("assignedTo", "name email role");
        }

        res.status(200).json({
            message: "Incident status updated successfully",
            incident: sanitizeIncidentForViewer(incident, req.user, collectionRole)
        });

    } catch (error) {
        console.error("Update Incident Status Error:", error.message);

        res.status(500).json({
            message: "Failed to update incident status",
            error: error.message
        });
    }
};

// ==================== GET SINGLE INCIDENT ====================
const getIncidentById = async (req, res) => {
    try {
        const { id } = req.params;

        const isObjectId = mongoose.Types.ObjectId.isValid(id);
        const isReferenceId = /^SN-\d{4}-\d{6}$/i.test(id);

        if (!isObjectId && !isReferenceId) {
            return res.status(400).json({
                message: "Invalid incident ID"
            });
        }

        const lookup = isObjectId
            ? { _id: id }
            : { referenceId: id.toUpperCase() };

        let incident = await Incident.findOne(lookup)
            .populate("reportedBy", "name email role")
            .populate("assignedTo", "name email role")
            .populate("history.updatedBy", "name email role");
        let collectionRole = "student";

        if (!incident) {
            incident = await StaffIncident.findOne(lookup)
                .populate("reportedBy", "name email role")
                .populate("history.updatedBy", "name email role");
            collectionRole = "staff";
        }

        if (!incident) {
            return res.status(404).json({
                message: "Incident not found"
            });
        }

        const reporterId = incident.reportedBy?._id?.toString() || "";
        const assignedId = incident.assignedTo?._id?.toString() || "";

        // Student can view only their own Student incident
        if (req.user.role === "student") {
            if (collectionRole !== "student" || reporterId !== req.user.userId) {
                return res.status(403).json({
                    message: "Access denied"
                });
            }
        }

        // Staff can view ONLY assigned Student incidents OR their own Staff reports
        if (req.user.role === "staff") {
            const canViewAssignedStudentIncident =
                collectionRole === "student" && assignedId === req.user.userId;
            const canViewOwnStaffReport =
                collectionRole === "staff" && reporterId === req.user.userId;

            if (!canViewAssignedStudentIncident && !canViewOwnStaffReport) {
                return res.status(403).json({
                    message: "Access denied"
                });
            }
        }

        // Admin can view any Student or Staff incident

        res.status(200).json({
            message: "Incident details fetched successfully",
            incident: sanitizeIncidentForViewer(incident, req.user, collectionRole)
        });

    } catch (error) {
        console.error("Get Incident By ID Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch incident details",
            error: error.message
        });
    }
};

// ==================== STREAM AUTHORIZED INCIDENT ATTACHMENT ====================
const downloadIncidentAttachment = async (req, res) => {
    try {
        const { id, attachmentId } = req.params;

        const isObjectId = mongoose.Types.ObjectId.isValid(id);
        const isReferenceId = /^SN-\d{4}-\d{6}$/i.test(id);

        if (!isObjectId && !isReferenceId) {
            return res.status(400).json({ message: "Invalid incident ID" });
        }

        if (!mongoose.Types.ObjectId.isValid(attachmentId)) {
            return res.status(400).json({ message: "Invalid attachment ID" });
        }

        const lookup = isObjectId ? { _id: id } : { referenceId: id.toUpperCase() };

        let incident = await Incident.findOne(lookup);
        let collectionRole = "student";

        if (!incident) {
            incident = await StaffIncident.findOne(lookup);
            collectionRole = "staff";
        }

        if (!incident) {
            return res.status(404).json({ message: "Incident not found" });
        }

        const reporterId = incident.reportedBy ? String(incident.reportedBy) : "";
        const assignedId = incident.assignedTo ? String(incident.assignedTo) : "";

        if (req.user.role === "student") {
            if (collectionRole !== "student" || reporterId !== req.user.userId) {
                return res.status(403).json({ message: "Access denied" });
            }
        } else if (req.user.role === "staff") {
            const canViewAssigned =
                collectionRole === "student" && assignedId === req.user.userId;
            const canViewOwn =
                collectionRole === "staff" && reporterId === req.user.userId;

            if (!canViewAssigned && !canViewOwn) {
                return res.status(403).json({ message: "Access denied" });
            }
        }

        const attachmentsList = Array.isArray(incident.attachments) ? incident.attachments : [];
        const attIndex = attachmentsList.findIndex(
            (item) => String(item._id) === String(attachmentId)
        );

        if (attIndex === -1) {
            return res.status(404).json({ message: "Attachment not found" });
        }

        const attachment = attachmentsList[attIndex];
        const isOriginalReporter = Boolean(reporterId && reporterId === req.user.userId);
        const ext =
            path.extname(attachment.originalName || "") ||
            (attachment.fileExtension ? `.${attachment.fileExtension}` : "");

        const rawName =
            incident.isAnonymous && !isOriginalReporter
                ? `Evidence-${attIndex + 1}${ext}`
                : attachment.originalName || `Evidence-${attIndex + 1}${ext}`;
        const safeFileName = rawName.replace(/["\\\r\n]/g, "_");

        const upstream = await fetch(attachment.url);
        if (!upstream.ok) {
            return res.status(502).json({
                message: "Unable to retrieve attachment from storage.",
            });
        }

        const arrayBuffer = await upstream.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const disposition = req.query.download === "1" ? "attachment" : "inline";
        res.setHeader(
            "Content-Type",
            attachment.mimeType || "application/octet-stream"
        );
        res.setHeader(
            "Content-Disposition",
            `${disposition}; filename="${safeFileName}"`
        );
        res.setHeader("Content-Length", buffer.length);
        res.setHeader("Cache-Control", "private, max-age=300");

        return res.status(200).send(buffer);
    } catch (error) {
        console.error("Download Incident Attachment Error:", error.message);
        return res.status(500).json({
            message: "Failed to load incident attachment",
            error: error.message,
        });
    }
};

module.exports = {
    createIncident,
    getMyIncidents,
    getStudentIncidents,
    getStaffIncidents,
    getAllIncidents,
    assignIncident,
    getAssignedIncidents,
    updateIncidentStatus,
    getIncidentById,
    downloadIncidentAttachment,
    sanitizeIncidentForViewer,
    generateReferenceId,
    reserveUniqueReferenceId,
    backfillAndMigrateStaffIncidents,
    backfillMissingReferenceIds: backfillAndMigrateStaffIncidents,
};
