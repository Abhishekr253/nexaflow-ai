
const express = require("express");

const {
  getAllFollowUps,
  getFollowUpById,
  createFollowUp,
  updateFollowUp,
  deleteFollowUp,
} = require("../controllers/followUpController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getAllFollowUps);
router.get("/:id", getFollowUpById);

router.post(
  "/",
  authorizeRoles("admin"),
  createFollowUp
);

router.put("/:id", updateFollowUp);

router.delete(
  "/:id",
  authorizeRoles("admin"),
  deleteFollowUp
);

module.exports = router;
