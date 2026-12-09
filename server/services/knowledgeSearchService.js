
const KnowledgeChunk = require("../models/KnowledgeChunk");
const {
    generateQueryEmbedding,
    EMBEDDING_DIMENSIONS,
} = require("./geminiEmbeddingService");

const VECTOR_INDEX_NAME = "nexaflow_knowledge_vector_index";

const searchKnowledge = async (question, ownerId, limit = 4) => {
    if (!question || typeof question !== "string" || !question.trim()) {
        throw new Error("A valid question is required");
    }

    if (!ownerId) {
        throw new Error("Knowledge base owner is required");
    }

    const queryEmbedding = await generateQueryEmbedding(question.trim());

    if (
        !Array.isArray(queryEmbedding) ||
        queryEmbedding.length !== EMBEDDING_DIMENSIONS
    ) {
        throw new Error("Invalid query embedding dimensions");
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 4, 1), 10);

    const results = await KnowledgeChunk.aggregate([
        {
            $vectorSearch: {
                index: VECTOR_INDEX_NAME,
                path: "embedding",
                queryVector: queryEmbedding,
                filter: {
                    owner: { $eq: ownerId },
                },
                numCandidates: 100,
                limit: safeLimit,
            },
        },
        {
            $project: {
                _id: 1,
                document: 1,
                chunkIndex: 1,
                content: 1,
                score: { $meta: "vectorSearchScore" },
            },
        },
    ]);

    return results;
};

module.exports = { searchKnowledge };
