
const express = require("express");

const {
  getAllSiteVisits,
  getSiteVisitById,
  createSiteVisit,
  updateSiteVisit,
  deleteSiteVisit,
} = require("../controllers/siteVisitController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getAllSiteVisits);
router.get("/:id", getSiteVisitById);

router.post(
  "/",
  authorizeRoles("admin"),
  createSiteVisit
);

router.put("/:id", updateSiteVisit);

router.delete(
  "/:id",
  authorizeRoles("admin"),
  deleteSiteVisit
);

module.exports = router;
