
const express = require("express");

const router = express.Router();

// Meta webhook verification
router.get("/webhook", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    const verifyToken = process.env.META_WHATSAPP_VERIFY_TOKEN;

    if (mode === "subscribe" && token === verifyToken) {
        console.log("WhatsApp webhook verified successfully");
        return res.status(200).send(challenge);
    }

    console.error("WhatsApp webhook verification failed");
    return res.sendStatus(403);
});

module.exports = router;
