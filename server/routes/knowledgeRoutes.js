
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const uploadKnowledgePDF = require("../middleware/knowledgeUpload");

const {
    uploadKnowledgeDocument,
    getKnowledgeDocuments,
    getKnowledgeDocumentById,
    deleteKnowledgeDocument,
} = require("../controllers/knowledgeController");

const {
    askKnowledgeQuestion,
} = require("../controllers/knowledgeChatController");

// Protect all knowledge base routes
router.use(protect);

// List all knowledge documents
router.get("/", getKnowledgeDocuments);

// Upload PDF
router.post(
    "/upload",
    uploadKnowledgePDF.single("file"),
    uploadKnowledgeDocument
);

// Ask questions using the knowledge base
router.post("/ask", askKnowledgeQuestion);

// Get document details
router.get("/:id", getKnowledgeDocumentById);

// Delete document
router.delete("/:id", deleteKnowledgeDocument);

module.exports = router;
