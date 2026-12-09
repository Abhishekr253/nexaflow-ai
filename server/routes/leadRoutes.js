
const express = require("express");
const router = express.Router();

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.use(protect);

const {
    getAllLeads,
    getLeadStats,
    getLeadById,
    updateLead,
    updateLeadStatus,
    addLeadNote,
    getLeadNotes,
    getLeadActivities,
    deleteLead,
    assignLead,
} = require("../controllers/leadController");

const {
    sendLeadReply,
} = require("../controllers/emailController");

router.get("/", getAllLeads);
router.get("/stats", getLeadStats);

// Lead notes
router.get("/:id/notes", getLeadNotes);
router.post("/:id/notes", addLeadNote);

// Send AI-generated customer reply
router.post("/:id/send-reply", sendLeadReply);

// Lead updates
router.patch("/:id", updateLead);
router.patch("/:id/status", updateLeadStatus);
router.patch("/:id/assign", authorizeRoles("admin"), assignLead);

// Lead details
router.get("/:id", getLeadById);

// Lead activity timeline
router.get("/:id/activities", getLeadActivities);

// Delete lead
router.delete("/:id", authorizeRoles("admin"), deleteLead); 

module.exports = router;
