const mongoose = require("mongoose");

const incidentSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true
        },

        description: {
            type: String,
            required: true
        },

        category: {
            type: String,
            required: true,
            enum: [
                "Ragging",
                "Bullying",
                "Harassment",
                "Theft",
                "Violence",
                "Property Damage",
                "Other"
            ]
        },

        location: {
            type: String,
            required: true
        },
        
        incidentDate: {
            type: Date,
            required: true
        },

        reportedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        isAnonymous: {
            type: Boolean,
            default: false
        },

        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        status: {
            type: String,
            enum: ["Pending", "In Progress", "Resolved", "Rejected"],
            default: "Pending"
        },

        history: [
            {
                action: {
                    type: String,
                    required: true
                },

                remark: {
                    type: String,
                    default: ""
                },

                updatedBy: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    required: true
                },

                createdAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ]
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Incident", incidentSchema);