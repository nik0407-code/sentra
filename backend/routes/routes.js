const express = require("express");
const { registerUser , loginUser} = require("../controllers/authController");

const router = express.Router();

// ==================== AUTH ROUTES ====================

router.post("/auth/register", registerUser);
router.post("/auth/login", loginUser);

// ==================== INCIDENT ROUTES ====================

// We'll add these later
// router.post("/incidents", createIncident);
// router.get("/incidents", getIncidents);

// ==================== AWARENESS ROUTES ====================

// We'll add these later
// router.get("/awareness", getAwareness);

module.exports = router;