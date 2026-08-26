const Incident = require("../models/Incident");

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

module.exports = {
    createIncident,
    getMyIncidents
};