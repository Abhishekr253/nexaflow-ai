
const express = require("express");

const {
  uploadProjectDocument,
  getProjectDocuments,
  getProjectDocumentById,
  downloadProjectDocument,
  updateProjectDocument,
  deleteProjectDocument,
} = require("../controllers/projectDocumentController");

const uploadProjectDocumentMiddleware = require(
  "../middleware/projectDocumentUpload"
);

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("admin"));

// Get all documents with filters
router.get("/", getProjectDocuments);

// Upload document to a project
router.post(
  "/project/:projectId",
  uploadProjectDocumentMiddleware.single("document"),
  uploadProjectDocument
);

// Get document details
router.get("/:id", getProjectDocumentById);

// Download document
router.get("/:id/download", downloadProjectDocument);

// Update document name, category and description
router.put("/:id", updateProjectDocument);

// Delete document
router.delete("/:id", deleteProjectDocument);

// Handle Multer errors
router.use((error, req, res, next) => {
  if (error instanceof require("multer").MulterError) {
    return res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "File size cannot exceed 10 MB"
          : error.message,
    });
  }

  if (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Document upload failed",
    });
  }

  next();
});

module.exports = router;
