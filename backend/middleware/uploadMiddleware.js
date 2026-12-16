const path = require("path");
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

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

module.exports = upload;
module.exports.handleAwarenessMediaUpload = handleAwarenessMediaUpload;
module.exports.MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_BYTES;
module.exports.MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_BYTES;
module.exports.isAllowedImage = isAllowedImage;
module.exports.isAllowedVideo = isAllowedVideo;
