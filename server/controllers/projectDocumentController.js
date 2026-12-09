
const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");

const ProjectDocument = require("../models/ProjectDocument");
const Project = require("../models/Project");

const uploadDirectory = path.resolve(
  __dirname,
  "..",
  "uploads",
  "project-documents"
);

const allowedExtensions = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".jpg",
  ".jpeg",
  ".png",
];

const allowedMimeTypes = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
];

const allowedCategories = [
  "Quotation",
  "Contract",
  "Floor Plan",
  "Invoice",
  "Site Photo",
  "Approval",
  "Other",
];

const getSafeFilePath = (storedName) => {
  const safeName = path.basename(storedName);
  const filePath = path.resolve(uploadDirectory, safeName);

  if (path.dirname(filePath) !== uploadDirectory) {
    throw new Error("Invalid file path");
  }

  return filePath;
};

// Upload a document to a project
const uploadProjectDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a document to upload",
      });
    }

    const { projectId } = req.params;
    const { category = "Other", description = "" } = req.body;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      await fs.unlink(req.file.path).catch(() => {});

      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      await fs.unlink(req.file.path).catch(() => {});

      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const extension = path.extname(req.file.originalname).toLowerCase();

    if (
      !allowedExtensions.includes(extension) ||
      !allowedMimeTypes.includes(req.file.mimetype)
    ) {
      await fs.unlink(req.file.path).catch(() => {});

      return res.status(400).json({
        success: false,
        message: "Unsupported document format",
      });
    }

    if (!allowedCategories.includes(category)) {
      await fs.unlink(req.file.path).catch(() => {});

      return res.status(400).json({
        success: false,
        message: "Invalid document category",
      });
    }

    const document = await ProjectDocument.create({
      project: project._id,
      originalName: path.basename(req.file.originalname),
      storedName: req.file.filename,
      filePath: req.file.path,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      category,
      description,
      uploadedBy: req.user._id,
    });

    const populatedDocument = await ProjectDocument.findById(
      document._id
    )
      .populate("project", "projectName projectType")
      .populate("uploadedBy", "name email");

    return res.status(201).json({
      success: true,
      message: "Document uploaded successfully",
      document: populatedDocument,
    });
  } catch (error) {
    if (req.file?.path) {
      await fs.unlink(req.file.path).catch(() => {});
    }

    console.error("Upload project document error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to upload document",
    });
  }
};

// Get documents with search and filters
const getProjectDocuments = async (req, res) => {
  try {
    const { projectId, category, search } = req.query;

    const filter = {};

    if (projectId) {
      if (!mongoose.Types.ObjectId.isValid(projectId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project ID",
        });
      }

      filter.project = projectId;
    }

    if (category) {
      if (!allowedCategories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid document category",
        });
      }

      filter.category = category;
    }

    if (search?.trim()) {
      filter.$or = [
        { originalName: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const documents = await ProjectDocument.find(filter)
      .select("-filePath -storedName -__v")
      .populate("project", "projectName projectType")
      .populate("uploadedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: documents.length,
      documents,
    });
  } catch (error) {
    console.error("Get project documents error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch project documents",
    });
  }
};

// Get one document
const getProjectDocumentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const document = await ProjectDocument.findById(id)
      .select("-filePath -storedName -__v")
      .populate("project", "projectName projectType")
      .populate("uploadedBy", "name email");

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    return res.status(200).json({
      success: true,
      document,
    });
  } catch (error) {
    console.error("Get project document error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch document",
    });
  }
};

// Securely download a document
const downloadProjectDocument = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const document = await ProjectDocument.findById(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const filePath = getSafeFilePath(document.storedName);

    await fs.access(filePath);

    return res.download(
      filePath,
      document.originalName,
      (error) => {
        if (error && !res.headersSent) {
          console.error("Document download error:", error);

          res.status(500).json({
            success: false,
            message: "Failed to download document",
          });
        }
      }
    );
  } catch (error) {
    console.error("Download project document error:", error);

    if (error.code === "ENOENT") {
      return res.status(404).json({
        success: false,
        message: "Stored document file not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to download document",
    });
  }
};

// Rename document and update metadata
const updateProjectDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { originalName, category, description } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const document = await ProjectDocument.findById(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (originalName !== undefined) {
      if (
        typeof originalName !== "string" ||
        !originalName.trim() ||
        originalName.length > 255 ||
        path.basename(originalName) !== originalName ||
        path.extname(originalName).toLowerCase() !==
          path.extname(document.originalName).toLowerCase()
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid document name. Keep the original file extension.",
        });
      }

      document.originalName = originalName.trim();
    }

    if (category !== undefined) {
      if (!allowedCategories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid document category",
        });
      }

      document.category = category;
    }

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        description.length > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "Description cannot exceed 1000 characters",
        });
      }

      document.description = description.trim();
    }

    await document.save();

    const updatedDocument = await ProjectDocument.findById(document._id)
      .select("-filePath -storedName -__v")
      .populate("project", "projectName projectType")
      .populate("uploadedBy", "name email");

    return res.status(200).json({
      success: true,
      message: "Document updated successfully",
      document: updatedDocument,
    });
  } catch (error) {
    console.error("Update project document error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update document",
    });
  }
};

// Delete document and stored file
const deleteProjectDocument = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    const document = await ProjectDocument.findById(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const filePath = getSafeFilePath(document.storedName);

    await ProjectDocument.findByIdAndDelete(id);

    await fs.unlink(filePath).catch((error) => {
      if (error.code !== "ENOENT") {
        console.error("Document file cleanup error:", error);
      }
    });

    return res.status(200).json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error) {
    console.error("Delete project document error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete document",
    });
  }
};

module.exports = {
  uploadProjectDocument,
  getProjectDocuments,
  getProjectDocumentById,
  downloadProjectDocument,
  updateProjectDocument,
  deleteProjectDocument,
};
