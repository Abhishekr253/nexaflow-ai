const axios = require("axios");
const mongoose = require("mongoose");
const Lead = require("../models/Lead");

const sendLeadReply = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lead ID",
      });
    }

    // Find lead
    const lead = await Lead.findOne({
  _id: id,
  ...(req.user.role === "employee"
    ? { assignedUser: req.user._id }
    : {}),
});

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    // Validate email
    if (!lead.email) {
      return res.status(400).json({
        success: false,
        message: "Lead does not have an email address",
      });
    }

    // Validate AI reply
    if (!lead.aiReply?.trim()) {
      return res.status(400).json({
        success: false,
        message: "AI-generated reply is not available",
      });
    }

    if (lead.aiReplySentAt) {
      return res.status(409).json({
        success: false,
        message: "AI reply has already been sent to this customer.",
        sentAt: lead.aiReplySentAt,
      });
    }

    const webhookUrl = process.env.N8N_SEND_REPLY_WEBHOOK_URL;
    const webhookSecret = process.env.N8N_SEND_REPLY_SECRET;

    if (!webhookUrl || !webhookSecret) {
      return res.status(500).json({
        success: false,
        message: "Email service is not configured",
      });
    }

    // Trigger n8n Gmail workflow
    const response = await axios.post(
      webhookUrl,
      {
        email: lead.email,
        aiReply: lead.aiReply,
      },
      {
        headers: {
          "x-nexaflow-secret": webhookSecret,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      },
    );

    if (!response.data?.success) {
      return res.status(502).json({
        success: false,
        message: "Email service did not confirm delivery",
      });
    }

    // Record successful email activity
    lead.aiReplySentAt = new Date();

    lead.activities.push({
      type: "email_sent",
      description: `AI-generated reply sent to ${lead.email}.`,
    });

    await lead.save();

    await lead.save();

    return res.status(200).json({
      success: true,
      message: "AI reply email sent successfully",
      email: lead.email,
    });
  } catch (error) {
    console.error(
      "Send lead reply error:",
      error.response?.data || error.message,
    );

    return res.status(500).json({
      success: false,
      message: "Unable to send AI reply email",
    });
  }
};

module.exports = {
  sendLeadReply,
};
