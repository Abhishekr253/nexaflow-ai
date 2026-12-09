
const mongoose = require("mongoose");

const projectDocumentSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },

    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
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
    },

    fileSize: {
      type: Number,
      required: true,
    },

    category: {
      type: String,
      enum: [
        "Quotation",
        "Contract",
        "Floor Plan",
        "Invoice",
        "Site Photo",
        "Approval",
        "Other",
      ],
      default: "Other",
      index: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "projectdocuments",
  }
);

projectDocumentSchema.index({ project: 1, createdAt: -1 });

module.exports = mongoose.model(
  "ProjectDocument",
  projectDocumentSchema
);
