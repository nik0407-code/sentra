const bcrypt = require("bcryptjs");
const User = require("../models/User");

// ==================== GET PROFILE ====================
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json({
      message: "Profile fetched successfully",
      user,
    });
  } catch (error) {
    console.error("Get Profile Error:", error.message);

    res.status(500).json({
      message: "Server error",
    });
  }
};

// ==================== UPDATE PROFILE ====================
const updateProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, currentPassword, newPassword } = req.body;

    // Check if user is updating their own profile
    if (id !== req.user.userId) {
      return res.status(403).json({
        message: "You can only update your own profile",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // ==================== UPDATE EMAIL ====================
    if (email) {
      const newEmail = email.trim().toLowerCase();

      if (!newEmail) {
        return res.status(400).json({
          message: "Email is required",
        });
      }

      const existingUser = await User.findOne({
        email: newEmail,
        _id: { $ne: id },
      });

      if (existingUser) {
        return res.status(400).json({
          message: "Email is already registered",
        });
      }

      user.email = newEmail;

      await user.save();

      return res.status(200).json({
        message: "Email updated successfully",
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    }

    // ==================== UPDATE PASSWORD ====================
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          message: "Current password is required",
        });
      }

      const isPasswordCorrect = await bcrypt.compare(
        currentPassword,
        user.password
      );

      if (!isPasswordCorrect) {
        return res.status(401).json({
          message: "Current password is incorrect",
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          message: "New password must be at least 6 characters",
        });
      }

      user.password = await bcrypt.hash(newPassword, 10);

      await user.save();

      return res.status(200).json({
        message: "Password updated successfully",
      });
    }

    return res.status(400).json({
      message: "Email or new password is required",
    });

  } catch (error) {
    console.error("Update Profile Error:", error.message);

    res.status(500).json({
      message: "Failed to update profile",
      error: error.message,
    });
  }
};

// ==================== GET ALL STAFF ====================
const getAllStaff = async (req, res) => {
  try {
    const staff = await User.find({ role: "staff" }).select(
      "-password"
    );

    res.status(200).json({
      message: "Staff fetched successfully",
      staff,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch staff",
      error: error.message,
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getAllStaff,
};