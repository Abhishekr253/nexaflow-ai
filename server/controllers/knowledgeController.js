
const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");

const KnowledgeDocument = require("../models/KnowledgeDocument");
const KnowledgeChunk = require("../models/KnowledgeChunk");

const {
    generateDocumentEmbedding,
} = require("../services/geminiEmbeddingService");

const {
    extractDocumentText,
    splitIntoChunks,
} = require("../services/knowledgeService");

const uploadDirectory = path.join(
    __dirname,
    "..",
    "uploads",
    "knowledge-base"
);

// Resolve the admin account that owns the knowledge base
const getKnowledgeOwnerId = (user) => {
    if (user.role === "admin") {
        return user._id;
    }

    return user.createdBy;
};

// Upload and process PDF

const uploadKnowledgeDocument = async (req, res) => {
    let document;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a PDF file",
            });
        }

        // Resolve and validate business knowledge owner
        const ownerId = getKnowledgeOwnerId(req.user);

        if (!ownerId) {
            await fs.unlink(req.file.path).catch(() => {});

            return res.status(403).json({
                success: false,
                message: "Business knowledge base access is not configured",
            });
        }

        // Create knowledge document
        document = await KnowledgeDocument.create({
            owner: ownerId,
            originalName: req.file.originalname,
            storedName: req.file.filename,
            filePath: req.file.path,
            mimeType: req.file.mimetype,
            fileSize: req.file.size,
            status: "processing",
        });

        // Extract document text based on uploaded file format
const extractedText = await extractDocumentText(
    req.file.path,
    req.file.mimetype
);

const chunks = splitIntoChunks(extractedText);

        if (!chunks.length) {
            throw new Error("No usable text chunks found in the PDF");
        }

        // Generate embeddings and prepare chunks
        const chunkDocuments = [];

        for (let index = 0; index < chunks.length; index++) {
            const content = chunks[index];

            const embedding = await generateDocumentEmbedding(
                content,
                document.originalName
            );

            chunkDocuments.push({
                owner: ownerId,
                document: document._id,
                chunkIndex: index,
                content,
                embedding,
            });
        }

        // Save all chunks
        await KnowledgeChunk.insertMany(chunkDocuments);

        // Mark document as ready
        document.status = "ready";
        document.chunkCount = chunks.length;
        await document.save();

        return res.status(201).json({
            success: true,
            message: "Document uploaded and processed successfully",
            document,
        });

    } catch (error) {
        console.error("Knowledge document processing error:", error);

        if (document) {
            // Clean up any partially inserted chunks
            await KnowledgeChunk.deleteMany({
                document: document._id,
            }).catch((cleanupError) => {
                console.error("Chunk cleanup error:", cleanupError);
            });

            document.status = "failed";
            document.errorMessage = error.message;

            await document.save().catch((saveError) => {
                console.error(
                    "Failed to update document status:",
                    saveError
                );
            });
        } else if (req.file?.path) {
            await fs.unlink(req.file.path).catch(() => {});
        }

        return res.status(500).json({
            success: false,
            message: "Failed to process the PDF",
        });
    }
};


// Get all uploaded documents
const getKnowledgeDocuments = async (req, res) => {
    try {
        const documents = await KnowledgeDocument.find({
    owner: getKnowledgeOwnerId(req.user),
})
            .select("-filePath -storedName -__v")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: documents.length,
            documents,
        });
    } catch (error) {
        console.error("Get knowledge documents error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch knowledge documents",
        });
    }
};

// Get one document
const getKnowledgeDocumentById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID",
            });
        }

        const document = await KnowledgeDocument.findOne({
    _id: id,
    owner: getKnowledgeOwnerId(req.user),
}).select("-filePath -storedName -__v");

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Knowledge document not found",
            });
        }

        return res.status(200).json({
            success: true,
            document,
        });
    } catch (error) {
        console.error("Get knowledge document error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch knowledge document",
        });
    }
};

// Delete document, chunks, and uploaded PDF
const deleteKnowledgeDocument = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID",
            });
        }

        const document = await KnowledgeDocument.findOne({
    _id: id,
    owner: getKnowledgeOwnerId(req.user),
});

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Knowledge document not found",
            });
        }

        await KnowledgeChunk.deleteMany({
    document: document._id,
    owner: getKnowledgeOwnerId(req.user),
});

        await KnowledgeDocument.findByIdAndDelete(document._id);

        // Resolve the filename inside the upload directory only.
        const safeFilePath = path.join(
            uploadDirectory,
            path.basename(document.storedName)
        );

        await fs.unlink(safeFilePath).catch((error) => {
            if (error.code !== "ENOENT") {
                console.error("PDF file cleanup error:", error);
            }
        });

        return res.status(200).json({
            success: true,
            message: "Knowledge document deleted successfully",
        });
    } catch (error) {
        console.error("Delete knowledge document error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete knowledge document",
        });
    }
};

module.exports = {
    uploadKnowledgeDocument,
    getKnowledgeDocuments,
    getKnowledgeDocumentById,
    deleteKnowledgeDocument,
};
