
const {
    answerKnowledgeQuestion,
} = require("../services/knowledgeAnswerService");

const askKnowledgeQuestion = async (req, res) => {
    try {
        const { question, history = [] } = req.body || {};

        if (
            typeof question !== "string" ||
            !question.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid question",
            });
        }

        if (question.trim().length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Question cannot exceed 1000 characters",
            });
        }

        if (!Array.isArray(history) || history.length > 20) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation history",
            });
        }

        const safeHistory = history
            .filter(
                (message) =>
                    message &&
                    ["user", "assistant"].includes(message.role) &&
                    typeof message.content === "string"
            )
            .slice(-10)
            .map((message) => ({
                role: message.role,
                content: message.content.slice(0, 2000),
            }));

        const ownerId =
    req.user.role === "admin"
        ? req.user._id
        : req.user.createdBy;

if (!ownerId) {
    return res.status(403).json({
        success: false,
        message: "Business knowledge base access is not configured",
    });
}

const result = await answerKnowledgeQuestion(
    question.trim(),
    safeHistory,
    ownerId
);

        return res.status(200).json({
            success: true,
            question: question.trim(),
            answer: result.answer,
            sources: result.sources,
        });
    } catch (error) {
        console.error("Knowledge chat error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to generate an answer. Please try again.",
        });
    }
};

module.exports = {
    askKnowledgeQuestion,
};
