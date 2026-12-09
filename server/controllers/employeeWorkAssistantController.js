
const {
    answerEmployeeWorkQuestion,
} = require("../services/employeeWorkAssistantService");

const chatWithEmployeeAssistant = async (req, res) => {
    try {
        const { question, history = [] } = req.body || {};

        if (
            typeof question !== "string" ||
            !question.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid question.",
            });
        }

        if (question.trim().length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Question cannot exceed 1000 characters.",
            });
        }

        if (!Array.isArray(history) || history.length > 20) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation history.",
            });
        }

        const safeHistory = history
            .filter(
                (message) =>
                    message &&
                    ["user", "assistant"].includes(message.role) &&
                    typeof message.content === "string"
            )
            .slice(-8)
            .map((message) => ({
                role: message.role,
                content: message.content.slice(0, 1500),
            }));

        const answer = await answerEmployeeWorkQuestion(
            req.user,
            question.trim(),
            safeHistory
        );

        return res.status(200).json({
            success: true,
            answer,
        });
    } catch (error) {
        console.error("Employee Work Assistant error:", {
    message: error.message,
    status: error.response?.status,
    data: error.response?.data,
    stack: error.stack,
});

        return res.status(500).json({
            success: false,
            message: "Unable to generate a response. Please try again.",
        });
    }
};

module.exports = {
    chatWithEmployeeAssistant,
};
