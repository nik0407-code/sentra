const mongoose = require("mongoose");
const Incident = require("../models/Incident");
const User = require("../models/User");

// ==================== CREATE INCIDENT ====================
const createIncident = async (req, res) => {
    try {
        const { title, description, category, location, incidentDate } = req.body;

        // Validate required fields
        if ( !title || !description || !category || !location || !incidentDate)
        {
            return res.status(400).json({
                message: "All incident fields are required"
            });
        }

        // Validate empty spaces
        if ( !title.trim() || !description.trim() || !category.trim() || !location.trim())
        {
            return res.status(400).json({
                message: "All incident fields are required"
            });
        }

        const incident = await Incident.create({
            title: title.trim(),
            description: description.trim(),
            category: category.trim(),
            location: location.trim(),
            incidentDate,
            reportedBy: req.user.userId,
        });

        res.status(201).json({
            message: "Incident reported successfully",
            incident
        });

    } catch (error) {
        console.error("Create Incident Error:", error.message);

        res.status(500).json({
            message: "Failed to report incident",
            error: error.message
        });
    }
};

// ==================== GET MY INCIDENTS ====================
const getMyIncidents = async (req, res) => {
    try {
        const incidents = await Incident.find({
            reportedBy: req.user.userId
        })
            .populate("assignedTo", "name email role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Incidents fetched successfully",
            incidents
        });

    } catch (error) {
        console.error("Get My Incidents Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch incidents",
            error: error.message
        });
    }
};

// ==================== GET ALL INCIDENTS ====================
const getAllIncidents = async (req, res) => {
    try {
        const incidents = await Incident.find()
            .populate("reportedBy", "name email role")
            .populate("assignedTo", "name email role")
            .populate("history.updatedBy", "name email role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "All incidents fetched successfully",
            incidents
        });

    } catch (error) {
        console.error("Get All Incidents Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch incidents",
            error: error.message
        });
    }
};

// ==================== ASSIGN / REASSIGN INCIDENT ====================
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

        await incident.populate(
            "assignedTo",
            "name email role"
        );

        await incident.populate(
            "history.updatedBy",
            "name email role"
        );

        res.status(200).json({
            message: "Incident assigned successfully",
            incident
        });

    } catch (error) {
        console.error("Assign Incident Error:", error.message);

        res.status(500).json({
            message: "Failed to assign incident",
            error: error.message
        });
    }
};

// ==================== GET ASSIGNED INCIDENTS ====================
const getAssignedIncidents = async (req, res) => {
    try {
        const incidents = await Incident.find({
            assignedTo: req.user.userId
        })
            .populate("reportedBy", "name email role")
            .populate("assignedTo", "name email role")
            .populate("history.updatedBy", "name email role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Assigned incidents fetched successfully",
            incidents
        });

    } catch (error) {
        console.error(
            "Get Assigned Incidents Error:",
            error.message
        );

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

        const incident = await Incident.findById(id);

        if (!incident) {
            return res.status(404).json({
                message: "Incident not found"
            });
        }

        // Staff can update only assigned incidents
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

        incident.status = status;

        incident.history.push({
            action: `Status changed to ${status}`,
            remark: remark.trim(),
            updatedBy: req.user.userId
        });

        await incident.save();

        await incident.populate(
            "history.updatedBy",
            "name email role"
        );

        await incident.populate(
            "assignedTo",
            "name email role"
        );

        res.status(200).json({
            message: "Incident status updated successfully",
            incident
        });

    } catch (error) {
        console.error(
            "Update Incident Status Error:",
            error.message
        );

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

        // Validate incident ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid incident ID"
            });
        }

        const incident = await Incident.findById(id)
            .populate("reportedBy", "name email role")
            .populate("assignedTo", "name email role")
            .populate("history.updatedBy", "name email role");

        if (!incident) {
            return res.status(404).json({
                message: "Incident not found"
            });
        }

        // Student can view only their own incident
        if (
            req.user.role === "student" &&
            incident.reportedBy._id.toString() !== req.user.userId
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        // Staff can view only assigned incidents
        if (
            req.user.role === "staff" &&
            (
                !incident.assignedTo ||
                incident.assignedTo._id.toString() !== req.user.userId
            )
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        // Admin can view any incident

        res.status(200).json({
            message: "Incident details fetched successfully",
            incident
        });

    } catch (error) {
        console.error(
            "Get Incident By ID Error:",
            error.message
        );

        res.status(500).json({
            message: "Failed to fetch incident details",
            error: error.message
        });
    }
};

module.exports = {
    createIncident,
    getMyIncidents,
    getAllIncidents,
    assignIncident,
    getAssignedIncidents,
    updateIncidentStatus,
    getIncidentById
};