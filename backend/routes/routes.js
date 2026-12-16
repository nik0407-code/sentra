const express = require("express");
const { registerUser , loginUser, verifySession} = require("../controllers/authController");
const { getProfile , getAllStaff , updateProfile, createStaff, deleteStaff} = require("../controllers/userController");
const { createIncident , getMyIncidents , getAllIncidents , assignIncident , getAssignedIncidents , updateIncidentStatus ,getIncidentById} = require("../controllers/incidentController");
const { createAwareness, getAllAwareness ,updateAwareness , deleteAwareness } = require("../controllers/awarenessController");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const { handleAwarenessMediaUpload } = require("../middleware/uploadMiddleware");


const router = express.Router();

// ==================== AUTH ROUTES ====================

router.post("/auth/register", registerUser);
router.post("/auth/login", loginUser);
router.get("/auth/session", authMiddleware, verifySession);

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

// Staff management - Admin only
router.get("/staff", authMiddleware, roleMiddleware("admin"),getAllStaff);
router.post("/staff", authMiddleware, roleMiddleware("admin"), createStaff);
router.delete("/staff/:id", authMiddleware, roleMiddleware("admin"), deleteStaff);

// Get logged-in user profile (Student, Staff, Admin)
router.get("/profile", authMiddleware, roleMiddleware("student", "staff", "admin"), getProfile);

//update user profile - shows logged in user profile
router.patch("/profile/:id", authMiddleware,updateProfile);

// ==================== INCIDENT ROUTES ====================

router.post("/CreateIncidents", authMiddleware , roleMiddleware("student", "staff") , createIncident );
router.get("/incidents/my", authMiddleware , roleMiddleware("student" , "staff") , getMyIncidents);
// Get all incidents - Admin only
router.get("/incidents" , authMiddleware, roleMiddleware("admin"), getAllIncidents );

// Assign incident to staff - Admin only
router.patch("/incidents/:id/assign" , authMiddleware , roleMiddleware("admin") , assignIncident);

// Get incidents assigned to logged-in staff
router.get("/incidents/assigned", authMiddleware, roleMiddleware("staff"), getAssignedIncidents );

//incident status update - staff only
router.patch("/incidents/:id/status", authMiddleware, roleMiddleware("staff","admin"), updateIncidentStatus);

// Get single incident details
router.get("/Singleincidents/:id", authMiddleware, roleMiddleware("student", "staff", "admin"),getIncidentById );



// ==================== AWARENESS ROUTES ====================

// Create awareness post (image or video)
router.post("/CreateAwareness", authMiddleware, roleMiddleware("admin"), handleAwarenessMediaUpload, createAwareness);

// Get all awareness posts
router.get("/AllAwareness",  authMiddleware,roleMiddleware("student", "staff", "admin"),getAllAwareness);

// Update awareness post (image or video)
router.patch("/UpdateAwareness/:id", authMiddleware, roleMiddleware("admin"), handleAwarenessMediaUpload, updateAwareness);

// Delete awareness post
router.delete("/DeleteAwareness/:id", authMiddleware,roleMiddleware("admin"),deleteAwareness);




module.exports = router;