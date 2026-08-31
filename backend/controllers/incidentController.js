const Incident = require("../models/Incident");
const User = require("../models/User");

// Create a new incident
const createIncident = async (req, res) => {
    try {
        const { title, description, category, location } = req.body;

        const incident = await Incident.create({
            title,
            description,
            category,
            location,
            reportedBy: req.user.userId,
        });

        res.status(201).json({
            message: "Incident reported successfully",
            incident
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to report incident",
            error: error.message
        });
    }
};

// Get incidents reported by logged-in student
const getMyIncidents = async (req, res) => {
    try {
        const incidents = await Incident.find({
            reportedBy: req.user.userId
        }).sort({ createdAt: -1 });

        res.status(200).json({
            message: "Incidents fetched successfully",
            incidents
        });

    } catch (error) {
        console.error("Get My Incidents Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch incidents",
            error: error.message
        });
    }
};

// Get all incidents - Admin only
const getAllIncidents = async (req, res) => {
    try {
        const incidents = await Incident.find()
            .populate("reportedBy", "name email role")
            .populate("assignedTo", "name email role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "All incidents fetched successfully",
            incidents
        });

    } catch (error) {
        console.error("Get All Incidents Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch incidents",
            error: error.message
        });
    }
};

// Assign an incident to a staff member - Admin only
const assignIncident = async (req, res) => {
    try {
        const { id } = req.params;
        const { staffId } = req.body;

        // Check if staffId is provided
        if (!staffId) {
            return res.status(400).json({
                message: "Staff ID is required",
            });
        }

        // Find the incident
        const incident = await Incident.findById(id);

        if (!incident) {
            return res.status(404).json({
                message: "Incident not found",
            });
        }

        // Find the staff member
        const staff = await User.findById(staffId);

        if (!staff) {
            return res.status(404).json({
                message: "Staff member not found",
            });
        }

        // Make sure the selected user is staff
        if (staff.role !== "staff") {
            return res.status(400).json({
                message: "Selected user is not a staff member",
            });
        }

        // Assign incident to staff
        incident.assignedTo = staffId;

        // Change status to In Progress
        incident.status = "In Progress";

        await incident.save();

        await incident.populate("assignedTo", "name email role");

        res.status(200).json({
            message: "Incident assigned successfully",
            incident,
        });
    } catch (error) {
        console.error("Assign Incident Error:", error.message);

        res.status(500).json({
            message: "Failed to assign incident",
            error: error.message,
        });
    }
};

// Get incidents assigned to logged-in staff
const getAssignedIncidents = async (req, res) => {
  try {
    const incidents = await Incident.find({
      assignedTo: req.user.userId,
    })
      .populate("reportedBy", "name email")
      .populate("assignedTo", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Assigned incidents fetched successfully",
      incidents,
    });
  } catch (error) {
    console.error("Get Assigned Incidents Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch assigned incidents",
      error: error.message,
    });
  }
};

module.exports = {
    createIncident,
    getMyIncidents,
    getAllIncidents,
    assignIncident,
    getAssignedIncidents,
};