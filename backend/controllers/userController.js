const User = require("../models/User");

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
  getAllStaff,
};