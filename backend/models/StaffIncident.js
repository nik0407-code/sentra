const mongoose = require("mongoose");
const { attachmentSchema, historyEntrySchema } = require("./Incident");

const staffIncidentSchema = new mongoose.Schema(
    {
        referenceId: {
            type: String,
            unique: true,
            sparse: true,
            trim: true,
            index: true
        },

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
            required: true,
            index: true
        },

        reporterRole: {
            type: String,
            enum: ["staff"],
            default: "staff",
            immutable: true
        },

        priority: {
            type: String,
            enum: ["Low", "Medium", "High", "Critical"],
            default: "Medium",
            index: true
        },

        isAnonymous: {
            type: Boolean,
            default: false
        },

        attachments: {
            type: [attachmentSchema],
            default: []
        },

        // Staff-reported incidents are resolved directly by Admin (no Staff assignment)
        status: {
            type: String,
            enum: ["Pending", "In Progress", "Resolved", "Rejected"],
            default: "Pending",
            index: true
        },

        history: [historyEntrySchema]
    },
    {
        timestamps: true,
        collection: "staffincidents"
    }
);

const StaffIncident =
    mongoose.models.StaffIncident ||
    mongoose.model("StaffIncident", staffIncidentSchema);

module.exports = StaffIncident;
