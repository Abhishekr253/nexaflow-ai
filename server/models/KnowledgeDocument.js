
const mongoose = require("mongoose");

const knowledgeDocumentSchema = new mongoose.Schema(
    {
        // Admin account that owns this business knowledge base
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        originalName: {
            type: String,
            required: true,
            trim: true,
        },
        storedName: {
            type: String,
            required: true,
            unique: true,
        },
        filePath: {
            type: String,
            required: true,
        },
        mimeType: {
            type: String,
            required: true,
            default: "application/pdf",
        },
        fileSize: {
            type: Number,
            required: true,
        },
        status: {
            type: String,
            enum: ["processing", "ready", "failed"],
            default: "processing",
        },
        chunkCount: {
            type: Number,
            default: 0,
        },
        errorMessage: {
            type: String,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "KnowledgeDocument",
    knowledgeDocumentSchema
);
