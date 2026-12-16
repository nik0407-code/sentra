const mongoose = require("mongoose");
const Awareness = require("../models/Awareness");
const cloudinary = require("../config/cloudinary");
const {
  MAX_IMAGE_SIZE_BYTES,
  isAllowedImage,
} = require("../middleware/uploadMiddleware");

const ALLOWED_CATEGORIES = Awareness.schema.path("category").enumValues;

// Helper function to extract Cloudinary public ID from media URL
const getPublicIdFromUrl = (mediaUrl) => {
  if (!mediaUrl || typeof mediaUrl !== "string") {
    return null;
  }

  const urlParts = mediaUrl.split("/upload/")[1];
  if (!urlParts) {
    return null;
  }

  const parts = urlParts.split("/");

  // Remove Cloudinary version
  if (parts[0].startsWith("v")) {
    parts.shift();
  }

  // Remove file extension
  parts[parts.length - 1] = parts[parts.length - 1].replace(/\.[^/.]+$/, "");

  return parts.join("/");
};

const resolveMediaTypeFromRecord = (awareness) => {
  if (awareness?.mediaType === "image" || awareness?.mediaType === "video") {
    return awareness.mediaType;
  }
  const url = awareness?.mediaUrl || awareness?.videoUrl || "";
  if (/\.(jpg|jpeg|png|webp)(\?|$)/i.test(url)) {
    return "image";
  }
  return "video";
};

const cleanupUploadedAsset = async (file) => {
  if (!file?.path) return;
  const publicId = getPublicIdFromUrl(file.path);
  if (!publicId) return;
  const resourceType = isAllowedImage(file) ? "image" : "video";
  await cloudinary.uploader
    .destroy(publicId, { resource_type: resourceType })
    .catch(() => {});
};

// Create awareness post with image or video - Admin only
const createAwareness = async (req, res) => {
  try {
    const { title, description, category } = req.body;

    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof category !== "string" ||
      !title.trim() ||
      !description.trim() ||
      !category.trim()
    ) {
      await cleanupUploadedAsset(req.file);
      return res.status(400).json({
        message: "Title, description and category are required",
      });
    }

    if (!ALLOWED_CATEGORIES.includes(category.trim())) {
      await cleanupUploadedAsset(req.file);
      return res.status(400).json({
        message: "Invalid awareness category",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "An image or video file is required",
      });
    }

    const mediaType = isAllowedImage(req.file) ? "image" : "video";

    if (mediaType === "image" && req.file.size > MAX_IMAGE_SIZE_BYTES) {
      await cleanupUploadedAsset(req.file);
      return res.status(400).json({
        message: "Image file size must not exceed 10 MB",
      });
    }

    const awareness = await Awareness.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      videoUrl: req.file.path,
      mediaUrl: req.file.path,
      mediaType,
      createdBy: req.user.userId,
    });

    res.status(201).json({
      message: "Awareness post created successfully",
      awareness,
    });
  } catch (error) {
    await cleanupUploadedAsset(req.file);
    console.error("Create Awareness Error:", error.message);

    res.status(500).json({
      message: "Failed to create awareness post",
      error: error.message,
    });
  }
};

// Get all awareness posts
const getAllAwareness = async (req, res) => {
  try {
    const awarenessPosts = await Awareness.find()
      .populate("createdBy", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Awareness posts fetched successfully",
      awarenessPosts,
    });
  } catch (error) {
    console.error("Get Awareness Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch awareness posts",
      error: error.message,
    });
  }
};

// Update awareness post - Admin only
const updateAwareness = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, category } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      await cleanupUploadedAsset(req.file);
      return res.status(400).json({
        message: "Invalid awareness post ID",
      });
    }

    const awareness = await Awareness.findById(id);

    if (!awareness) {
      await cleanupUploadedAsset(req.file);
      return res.status(404).json({
        message: "Awareness post not found",
      });
    }

    if (typeof title === "string" && title.trim()) {
      awareness.title = title.trim();
    }

    if (typeof description === "string" && description.trim()) {
      awareness.description = description.trim();
    }

    if (typeof category === "string" && category.trim()) {
      if (!ALLOWED_CATEGORIES.includes(category.trim())) {
        await cleanupUploadedAsset(req.file);
        return res.status(400).json({
          message: "Invalid awareness category",
        });
      }
      awareness.category = category.trim();
    }

    if (req.file) {
      const newMediaType = isAllowedImage(req.file) ? "image" : "video";

      if (newMediaType === "image" && req.file.size > MAX_IMAGE_SIZE_BYTES) {
        await cleanupUploadedAsset(req.file);
        return res.status(400).json({
          message: "Image file size must not exceed 10 MB",
        });
      }

      const oldUrl = awareness.mediaUrl || awareness.videoUrl;
      const publicId = getPublicIdFromUrl(oldUrl);
      const oldResourceType = resolveMediaTypeFromRecord(awareness);

      if (publicId) {
        const cloudinaryResult = await cloudinary.uploader.destroy(publicId, {
          resource_type: oldResourceType,
        });

        if (
          cloudinaryResult.result !== "ok" &&
          cloudinaryResult.result !== "not found"
        ) {
          await cleanupUploadedAsset(req.file);
          return res.status(500).json({
            message: "Failed to delete old media from Cloudinary",
          });
        }
      }

      awareness.videoUrl = req.file.path;
      awareness.mediaUrl = req.file.path;
      awareness.mediaType = newMediaType;
    }

    await awareness.save();

    res.status(200).json({
      message: "Awareness post updated successfully",
      awareness,
    });
  } catch (error) {
    await cleanupUploadedAsset(req.file);
    console.error("Update Awareness Error:", error.message);

    res.status(500).json({
      message: "Failed to update awareness post",
      error: error.message,
    });
  }
};

// Delete awareness post - Admin only
const deleteAwareness = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid awareness post ID",
      });
    }

    const awareness = await Awareness.findById(id);

    if (!awareness) {
      return res.status(404).json({
        message: "Awareness post not found",
      });
    }

    const mediaUrl = awareness.mediaUrl || awareness.videoUrl;
    const publicId = getPublicIdFromUrl(mediaUrl);
    const resourceType = resolveMediaTypeFromRecord(awareness);

    if (publicId) {
      const cloudinaryResult = await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
      });

      if (
        cloudinaryResult.result !== "ok" &&
        cloudinaryResult.result !== "not found"
      ) {
        return res.status(500).json({
          message: "Failed to delete media from Cloudinary",
          cloudinaryResult,
        });
      }
    }

    await Awareness.findByIdAndDelete(id);

    res.status(200).json({
      message: "Awareness post deleted successfully",
    });
  } catch (error) {
    console.error("Delete Awareness Error:", error.message);

    res.status(500).json({
      message: "Failed to delete awareness post",
      error: error.message,
    });
  }
};

module.exports = {
  createAwareness,
  getAllAwareness,
  updateAwareness,
  deleteAwareness,
  getPublicIdFromUrl,
  resolveMediaTypeFromRecord,
};
