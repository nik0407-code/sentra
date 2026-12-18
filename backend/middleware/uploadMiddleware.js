const path = require("path");
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

// ==================== AWARENESS MEDIA CONSTANTS ====================
const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const ALLOWED_VIDEO_MIMES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/x-msvideo",
]);
const ALLOWED_VIDEO_EXTS = new Set([".mp4", ".mov", ".avi"]);

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

const isAllowedImage = (file) => {
  const ext = path.extname(file?.originalname || "").toLowerCase();
  return ALLOWED_IMAGE_MIMES.has(file?.mimetype) && ALLOWED_IMAGE_EXTS.has(ext);
};

const isAllowedVideo = (file) => {
  const ext = path.extname(file?.originalname || "").toLowerCase();
  return ALLOWED_VIDEO_MIMES.has(file?.mimetype) && ALLOWED_VIDEO_EXTS.has(ext);
};

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    if (isAllowedImage(file)) {
      return {
        folder: "sentra/awareness-images",
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
      };
    }

    return {
      folder: "sentra/awareness-videos",
      resource_type: "video",
      allowed_formats: ["mp4", "mov", "avi"],
    };
  },
});

const fileFilter = (req, file, cb) => {
  if (isAllowedImage(file) || isAllowedVideo(file)) {
    return cb(null, true);
  }

  const error = new Error(
    "Unsupported file format. Allowed images: JPG, JPEG, PNG, WEBP. Allowed videos: MP4, MOV, AVI."
  );
  error.statusCode = 400;
  return cb(error, false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_VIDEO_SIZE_BYTES,
  },
});

// Accept either "video" (existing field) or "media" and return clean JSON errors
const handleAwarenessMediaUpload = (req, res, next) => {
  const middleware = upload.fields([
    { name: "video", maxCount: 1 },
    { name: "media", maxCount: 1 },
  ]);

  middleware(req, res, (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "File exceeds the maximum allowed size of 100 MB.",
        });
      }
      return res.status(err.statusCode || 400).json({
        message: err.message || "Invalid media upload.",
      });
    }

    if (!req.file && req.files) {
      req.file = req.files.video?.[0] || req.files.media?.[0] || null;
    }

    next();
  });
};

// ==================== INCIDENT EVIDENCE ATTACHMENTS ====================
const MAX_INCIDENT_FILES = 5;
const MAX_INCIDENT_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_INCIDENT_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_INCIDENT_AUDIO_BYTES = 20 * 1024 * 1024; // 20 MB (MP3)
const MAX_INCIDENT_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB (MP4)

const INCIDENT_ATTACHMENT_RULES = [
  {
    fileType: "image",
    resourceType: "image",
    mimes: new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]),
    exts: new Set([".jpg", ".jpeg", ".png", ".webp"]),
    allowedFormats: ["jpg", "jpeg", "png", "webp"],
    maxBytes: MAX_INCIDENT_IMAGE_BYTES,
    maxLabel: "10 MB",
  },
  {
    fileType: "pdf",
    resourceType: "raw",
    mimes: new Set(["application/pdf"]),
    exts: new Set([".pdf"]),
    allowedFormats: ["pdf"],
    maxBytes: MAX_INCIDENT_PDF_BYTES,
    maxLabel: "10 MB",
  },
  {
    fileType: "video",
    resourceType: "video",
    mimes: new Set(["video/mp4"]),
    exts: new Set([".mp4"]),
    allowedFormats: ["mp4"],
    maxBytes: MAX_INCIDENT_VIDEO_BYTES,
    maxLabel: "100 MB",
  },
  {
    fileType: "audio",
    resourceType: "video", // Cloudinary stores MP3 under resource_type "video"
    mimes: new Set(["audio/mpeg", "audio/mp3"]),
    exts: new Set([".mp3"]),
    allowedFormats: ["mp3"],
    maxBytes: MAX_INCIDENT_AUDIO_BYTES,
    maxLabel: "20 MB",
  },
];

const classifyIncidentAttachment = (file) => {
  const ext = path.extname(file?.originalname || "").toLowerCase();
  const mime = (file?.mimetype || "").split(";")[0].trim().toLowerCase();

  return (
    INCIDENT_ATTACHMENT_RULES.find(
      (rule) => rule.mimes.has(mime) && rule.exts.has(ext)
    ) || null
  );
};

const cleanupIncidentFiles = async (files = []) => {
  if (!Array.isArray(files) || files.length === 0) return;

  await Promise.all(
    files.map(async (file) => {
      const publicId = file?.filename || file?.public_id;
      if (!publicId) return;
      const rule = classifyIncidentAttachment(file);
      const resourceType = rule?.resourceType || "image";
      await cloudinary.uploader
        .destroy(publicId, { resource_type: resourceType })
        .catch(() => {});
    })
  );
};

const incidentStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const rule = classifyIncidentAttachment(file);
    if (!rule) {
      throw new Error("Unsupported attachment file format.");
    }

    // Do not include original filenames or user identifiers in Cloudinary public_id
    return {
      folder: "sentra/incident-attachments",
      resource_type: rule.resourceType,
      allowed_formats: rule.allowedFormats,
    };
  },
});

const incidentFileFilter = (req, file, cb) => {
  if (classifyIncidentAttachment(file)) {
    return cb(null, true);
  }

  const error = new Error(
    "Unsupported attachment format. Allowed types: JPG, JPEG, PNG, WEBP, PDF, MP4, MP3."
  );
  error.statusCode = 400;
  return cb(error, false);
};

const uploadIncidentAttachments = multer({
  storage: incidentStorage,
  fileFilter: incidentFileFilter,
  limits: {
    fileSize: MAX_INCIDENT_VIDEO_BYTES,
    files: MAX_INCIDENT_FILES,
  },
});

const handleIncidentAttachmentsUpload = (req, res, next) => {
  // Support standard JSON requests (no attachments) seamlessly
  const contentType = (req.headers["content-type"] || "").toLowerCase();
  if (!contentType.includes("multipart/form-data")) {
    return next();
  }

  const middleware = uploadIncidentAttachments.array(
    "attachments",
    MAX_INCIDENT_FILES
  );

  middleware(req, res, async (err) => {
    if (err) {
      console.error("Incident attachment upload error:", {
        name: err?.name,
        code: err?.code,
        httpCode: err?.http_code,
        statusCode: err?.statusCode,
        message: err?.message,
        cloudinaryConfigured: Boolean(
          process.env.CLOUDINARY_CLOUD_NAME &&
            process.env.CLOUDINARY_API_KEY &&
            process.env.CLOUDINARY_API_SECRET
        ),
        userRole: req.user?.role,
      });

      await cleanupIncidentFiles(req.files);
      if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({
          message: `You can upload up to ${MAX_INCIDENT_FILES} attachment files per incident.`,
        });
      }
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "One or more files exceed the maximum allowed size of 100 MB.",
        });
      }
      const statusCode =
        err.statusCode ||
        (err.http_code >= 400 && err.http_code < 600 ? err.http_code : 400);
      return res.status(statusCode).json({
        message: err.message || "Invalid incident attachment upload.",
      });
    }

    next();
  });
};

module.exports = upload;
module.exports.handleAwarenessMediaUpload = handleAwarenessMediaUpload;
module.exports.MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_BYTES;
module.exports.MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_BYTES;
module.exports.isAllowedImage = isAllowedImage;
module.exports.isAllowedVideo = isAllowedVideo;

module.exports.handleIncidentAttachmentsUpload = handleIncidentAttachmentsUpload;
module.exports.classifyIncidentAttachment = classifyIncidentAttachment;
module.exports.cleanupIncidentFiles = cleanupIncidentFiles;
module.exports.MAX_INCIDENT_FILES = MAX_INCIDENT_FILES;
module.exports.MAX_INCIDENT_IMAGE_BYTES = MAX_INCIDENT_IMAGE_BYTES;
module.exports.MAX_INCIDENT_PDF_BYTES = MAX_INCIDENT_PDF_BYTES;
module.exports.MAX_INCIDENT_AUDIO_BYTES = MAX_INCIDENT_AUDIO_BYTES;
module.exports.MAX_INCIDENT_VIDEO_BYTES = MAX_INCIDENT_VIDEO_BYTES;
