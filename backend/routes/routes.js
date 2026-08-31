const express = require("express");
const { registerUser , loginUser} = require("../controllers/authController");
const { getProfile , getAllStaff} = require("../controllers/userController");
const { createIncident , getMyIncidents , getAllIncidents , assignIncident , getAssignedIncidents} = require("../controllers/incidentController");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");


const router = express.Router();

// ==================== AUTH ROUTES ====================

router.post("/auth/register", registerUser);
router.post("/auth/login", loginUser);

// ==================== INCIDENT ROUTES ====================

router.post("/incidents", authMiddleware , roleMiddleware("student", "staff") , createIncident );
router.get("/incidents/my", authMiddleware , roleMiddleware("student" , "staff") , getMyIncidents);
// Get all incidents - Admin only
router.get("/incidents" , authMiddleware, roleMiddleware("admin"), getAllIncidents );
// Assign incident to staff - Admin only
router.patch("/incidents/:id/assign" , authMiddleware , roleMiddleware("admin") , assignIncident);
// Get incidents assigned to logged-in staff
router.get("/incidents/assigned", authMiddleware, roleMiddleware("staff"), getAssignedIncidents );

// ==================== AWARENESS ROUTES ====================

// We'll add these later
// router.get("/awareness", getAwareness);



// Protected user route
router.get("/profile", authMiddleware, getProfile);
// Get all staff members - Admin only
router.get("/staff", authMiddleware, roleMiddleware("admin"), getAllStaff );

// Student route
router.get(
"/student-dashboard",
  authMiddleware,
  roleMiddleware("student"),
  (req, res) => {
    res.status(200).json({
      message: "Welcome to Student Dashboard",
      user: req.user,
    });
  }
);

// Staff route
router.get(
  "/staff-dashboard",
  authMiddleware,
  roleMiddleware("staff"),
  (req, res) => {
    res.status(200).json({
      message: "Welcome to Staff Dashboard",
      user: req.user,
    });
  }
);

// Admin route
router.get(
  "/admin-dashboard",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res) => {
    res.status(200).json({
      message: "Welcome to Admin Dashboard",
      user: req.user,
    });
  }
);


module.exports = router;