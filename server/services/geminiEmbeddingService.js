
const axios = require("axios");

const GEMINI_API_URL =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent";

const EMBEDDING_DIMENSIONS = 768;

// Generate an embedding for a document chunk
const generateDocumentEmbedding = async (text, title = "none") => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Gemini API key is missing");
    }

    const response = await axios.post(
        GEMINI_API_URL,
        {
            content: {
                parts: [
                    {
                        text: `task: search result | title: ${title} | text: ${text}`,
                    },
                ],
            },
            output_dimensionality: EMBEDDING_DIMENSIONS,
        },
        {
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": process.env.GEMINI_API_KEY,
            },
            timeout: 30000,
        }
    );

    const embedding = response.data?.embedding?.values;

    if (
        !Array.isArray(embedding) ||
        embedding.length !== EMBEDDING_DIMENSIONS
    ) {
        throw new Error("Invalid embedding received from Gemini");
    }

    return embedding;
};

// Generate an embedding for a user's search question
const generateQueryEmbedding = async (question) => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Gemini API key is missing");
    }

    const response = await axios.post(
        GEMINI_API_URL,
        {
            content: {
                parts: [
                    {
                        text: `task: question answering | query: ${question}`,
                    },
                ],
            },
            output_dimensionality: EMBEDDING_DIMENSIONS,
        },
        {
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": process.env.GEMINI_API_KEY,
            },
            timeout: 30000,
        }
    );

    const embedding = response.data?.embedding?.values;

    if (
        !Array.isArray(embedding) ||
        embedding.length !== EMBEDDING_DIMENSIONS
    ) {
        throw new Error("Invalid embedding received from Gemini");
    }

    return embedding;
};

module.exports = {
    generateDocumentEmbedding,
    generateQueryEmbedding,
    EMBEDDING_DIMENSIONS,
};
