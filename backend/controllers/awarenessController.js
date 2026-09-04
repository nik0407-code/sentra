const Awareness = require("../models/Awareness");

const cloudinary = require("../config/cloudinary");


// Helper function to extract Cloudinary public ID from video URL
const getPublicIdFromUrl = (videoUrl) => {
  const urlParts = videoUrl.split("/upload/")[1];

  if (!urlParts) {
    return null;
  }

  const parts = urlParts.split("/");

  // Remove Cloudinary version
  if (parts[0].startsWith("v")) {
    parts.shift();
  }

  // Remove file extension
  parts[parts.length - 1] = parts[parts.length - 1].replace(
    /\.[^/.]+$/,
    ""
  );

  return parts.join("/");
};


// Create awareness post with video - Admin only
const createAwareness = async (req, res) => {
  try {
    const { title, description, category } = req.body;

    // Validate required fields
    if (!title || !description || !category) {
      return res.status(400).json({
        message: "Title, description and category are required",
      });
    }

    // Check if video is uploaded
    if (!req.file) {
      return res.status(400).json({
        message: "Video is required",
      });
    }

    // Create awareness post
    const awareness = await Awareness.create({
      title,
      description,
      category,
      videoUrl: req.file.path,
      createdBy: req.user.userId,
    });

    res.status(201).json({
      message: "Awareness post created successfully",
      awareness,
    });

  } catch (error) {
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

    // Find awareness post
    const awareness = await Awareness.findById(id);

    if (!awareness) {
      return res.status(404).json({
        message: "Awareness post not found",
      });
    }

    // Update title if provided
    if (title) {
      awareness.title = title;
    }

    // Update description if provided
    if (description) {
      awareness.description = description;
    }

    // Update category if provided
    if (category) {
      awareness.category = category;
    }

    // Update video if a new video is uploaded
    if (req.file) {

      // Get public ID of old video
      const publicId = getPublicIdFromUrl(
        awareness.videoUrl
      );

      // Delete old video from Cloudinary
      if (publicId) {
        const cloudinaryResult =
          await cloudinary.uploader.destroy(publicId, {
            resource_type: "video",
          });

        console.log(
          "Old video delete result:",
          cloudinaryResult
        );

        // Stop if old video was not deleted
        if (cloudinaryResult.result !== "ok") {
          return res.status(500).json({
            message:
              "Failed to delete old video from Cloudinary",
          });
        }
      }

      // Save new video URL
      awareness.videoUrl = req.file.path;
    }

    // Save changes
    await awareness.save();

    res.status(200).json({
      message: "Awareness post updated successfully",
      awareness,
    });

  } catch (error) {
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

    // Find awareness post
    const awareness = await Awareness.findById(id);

    if (!awareness) {
      return res.status(404).json({
        message: "Awareness post not found",
      });
    }

    // Get Cloudinary public ID from stored video URL
    const publicId = getPublicIdFromUrl(
      awareness.videoUrl
    );

    // Delete video from Cloudinary first
    if (publicId) {
      const cloudinaryResult =
        await cloudinary.uploader.destroy(publicId, {
          resource_type: "video",
        });

      console.log(
        "Cloudinary delete result:",
        cloudinaryResult
      );

      if (cloudinaryResult.result !== "ok") {
        return res.status(500).json({
          message: "Failed to delete video from Cloudinary",
          cloudinaryResult,
        });
      }
    }

    // Delete awareness post from MongoDB
    await Awareness.findByIdAndDelete(id);

    res.status(200).json({
      message: "Awareness post and video deleted successfully",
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
};