const crypto = require("crypto");



const requireN8nSecret = (req, res, next) => {
    console.log("N8N AUTH REQUEST:", {
    pid: process.pid,
    method: req.method,
    url: req.originalUrl,
    time: new Date().toISOString(),
});
    const configuredSecret = process.env.N8N_REMINDER_SECRET;
    const providedSecret = req.headers["x-nexaflow-reminder-secret"];

    if (!configuredSecret) {
        return res.status(500).json({
            success: false,
            message: "N8N authentication is not configured",
        });
    }

    if (typeof providedSecret !== "string") {
        return res.status(401).json({
            success: false,
            message: "Unauthorized service request",
        });
    }

    const configuredBuffer = Buffer.from(configuredSecret);
    const providedBuffer = Buffer.from(providedSecret);

    if (configuredBuffer.length !== providedBuffer.length) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized service request",
        });
    }

    const isValid = crypto.timingSafeEqual(
        configuredBuffer,
        providedBuffer
    );

    if (!isValid) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized service request",
        });
    }

    console.log("N8N AUTH: SECRET VALID");

    next();
};

module.exports = { requireN8nSecret };