const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Incident = require("../models/Incident");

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
    const staff = await User.find({ role: "staff" })
      .select("-password")
      .sort({ createdAt: -1 });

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

// ==================== CREATE STAFF (ADMIN ONLY) ====================
const createStaff = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Full name, email address, and temporary password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Temporary password must be at least 6 characters",
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        message: "Email is already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Role is assigned strictly on the backend
    const created = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "staff",
    });

    res.status(201).json({
      message: "Staff member added successfully",
      staff: {
        _id: created._id,
        name: created.name,
        email: created.email,
        role: created.role,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      },
    });
  } catch (error) {
    console.error("Create Staff Error:", error.message);

    res.status(500).json({
      message: "Failed to create staff member",
    });
  }
};

// ==================== DELETE STAFF (ADMIN ONLY) ====================
const deleteStaff = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid staff ID",
      });
    }

    // Prevent Admin from deleting their own account
    if (String(id) === String(req.user.userId)) {
      return res.status(403).json({
        message: "You cannot remove your own account",
      });
    }

    const targetUser = await User.findById(id).select("-password");
    if (!targetUser) {
      return res.status(404).json({
        message: "Staff member not found",
      });
    }

    if (targetUser.role !== "staff") {
      return res.status(403).json({
        message: "Only staff accounts can be removed through this endpoint",
      });
    }

    // Protect incident assignments and audit records before deleting staff
    const assignedCount = await Incident.countDocuments({ assignedTo: id });
    if (assignedCount > 0) {
      return res.status(409).json({
        message: `Cannot remove ${targetUser.name} because ${assignedCount} incident${
          assignedCount === 1 ? " is" : "s are"
        } still assigned to them. Please reassign those incidents to another staff member first.`,
        assignedCount,
      });
    }

    await User.findByIdAndDelete(id);

    res.status(200).json({
      message: "Staff member removed successfully",
      deletedStaffId: id,
    });
  } catch (error) {
    console.error("Delete Staff Error:", error.message);

    res.status(500).json({
      message: "Failed to remove staff member",
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getAllStaff,
  createStaff,
  deleteStaff,
};
