const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema(
    {
        url: {
            type: String,
            required: true
        },
        publicId: {
            type: String,
            required: true
        },
        originalName: {
            type: String,
            required: true,
            trim: true
        },
        fileExtension: {
            type: String,
            default: "",
            trim: true
        },
        mimeType: {
            type: String,
            required: true
        },
        resourceType: {
            type: String,
            enum: ["image", "video", "raw"],
            required: true
        },
        fileType: {
            type: String,
            enum: ["image", "pdf", "video", "audio"],
            required: true
        },
        size: {
            type: Number,
            required: true
        },
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    },
    { _id: true }
);

const historyEntrySchema = new mongoose.Schema(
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
    },
    { _id: true }
);

const incidentSchema = new mongoose.Schema(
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
            required: true
        },

        reporterRole: {
            type: String,
            enum: ["student", "staff"],
            default: "student",
            index: true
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

        history: [historyEntrySchema]
    },
    {
        timestamps: true
    }
);

const counterSchema = new mongoose.Schema({
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 }
});

const Counter =
    mongoose.models.Counter || mongoose.model("Counter", counterSchema);

const Incident =
    mongoose.models.Incident || mongoose.model("Incident", incidentSchema);

module.exports = Incident;
module.exports.Counter = Counter;
module.exports.attachmentSchema = attachmentSchema;
module.exports.historyEntrySchema = historyEntrySchema;
