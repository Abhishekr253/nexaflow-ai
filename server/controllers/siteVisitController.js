
const mongoose = require("mongoose");
const SiteVisit = require("../models/SiteVisit");
const Project = require("../models/Project");
const User = require("../models/User");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const populateVisit = (query) =>
  query
    .populate({
      path: "project",
      select: "projectName status projectType lead projectManager teamMembers",
      populate: {
        path: "lead",
        select: "customerName email phone",
      },
    })
    .populate("assignedTo", "name email")
    .populate("createdBy", "name email");

const canAccessVisit = (visit, userId) => {
  const id = userId.toString();

 const isAssigned = (visit.assignedTo || []).some((user) =>
  (user?._id || user).toString() === userId.toString()
);

  const projectManager =
    visit.project?.projectManager?.toString() === id;

  const teamMember = visit.project?.teamMembers?.some(
    (member) => member.toString() === id
  );

  return isAssigned || projectManager || teamMember;
};

// GET /api/site-visits
const getAllSiteVisits = async (req, res, next) => {
  try {
    const { project, status, from, to } = req.query;
    const filter = {};

    if (project) {
      if (!isValidId(project)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project ID.",
        });
      }
      filter.project = project;
    }

    if (status) filter.status = status;

    if (from || to) {
      filter.visitDate = {};

      if (from) filter.visitDate.$gte = new Date(from);
      if (to) filter.visitDate.$lte = new Date(to);
    }

    const visits = await populateVisit(
      SiteVisit.find(filter).sort({ visitDate: 1 })
    );

    let results = visits;

    if (req.user.role !== "admin") {
      results = visits.filter((visit) =>
        canAccessVisit(visit, req.user._id)
      );
    }

    return res.status(200).json({
      success: true,
      count: results.length,
      visits: results,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/site-visits/:id
const getSiteVisitById = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid site visit ID.",
      });
    }

    const visit = await populateVisit(
      SiteVisit.findById(req.params.id)
    );

    if (!visit) {
      return res.status(404).json({
        success: false,
        message: "Site visit not found.",
      });
    }

    if (
      req.user.role !== "admin" &&
      !canAccessVisit(visit, req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this site visit.",
      });
    }

    return res.status(200).json({
      success: true,
      visit,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/site-visits (admin only)
const createSiteVisit = async (req, res, next) => {
  try {
    const {
      project,
      title,
      purpose,
      visitDate,
      location,
      assignedTo,
      notes,
    } = req.body;

    if (
      !project ||
      !title?.trim() ||
      !visitDate ||
      !location?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Project, title, visit date, and location are required.",
      });
    }

    if (!isValidId(project)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const projectExists = await Project.findById(project);

    if (!projectExists) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const parsedDate = new Date(visitDate);

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid visit date.",
      });
    }

    const employeeIds = Array.isArray(assignedTo)
      ? [...new Set(assignedTo.map(String))]
      : [];

    for (const id of employeeIds) {
      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assigned employee ID.",
        });
      }
    }

    if (employeeIds.length) {
      const employees = await User.find({
        _id: { $in: employeeIds },
        role: "employee",
        isActive: true,
      }).select("_id");

      if (employees.length !== employeeIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more assigned employees are invalid or inactive.",
        });
      }
    }

    const visit = await SiteVisit.create({
      project,
      title: title.trim(),
      purpose,
      visitDate: parsedDate,
      location: location.trim(),
      assignedTo: employeeIds,
      notes: notes || "",
      createdBy: req.user._id,
    });

    const populatedVisit = await populateVisit(
      SiteVisit.findById(visit._id)
    );

    return res.status(201).json({
      success: true,
      message: "Site visit scheduled successfully.",
      visit: populatedVisit,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/site-visits/:id
const updateSiteVisit = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid site visit ID.",
      });
    }

    const visit = await SiteVisit.findById(req.params.id).populate(
      "project",
      "projectManager teamMembers"
    );

    if (!visit) {
      return res.status(404).json({
        success: false,
        message: "Site visit not found.",
      });
    }

    const isAdmin = req.user.role === "admin";

    if (!isAdmin && !canAccessVisit(visit, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this site visit.",
      });
    }

    const adminFields = [
      "title",
      "purpose",
      "visitDate",
      "location",
      "assignedTo",
    ];

    const employeeFields = ["status", "notes", "outcome"];

    const allowedFields = isAdmin
      ? [...adminFields, ...employeeFields]
      : employeeFields;

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        visit[field] = req.body[field];
      }
    }

    if (req.body.assignedTo !== undefined && isAdmin) {
      if (!Array.isArray(req.body.assignedTo)) {
        return res.status(400).json({
          success: false,
          message: "Assigned employees must be an array.",
        });
      }

      const employeeIds = [...new Set(req.body.assignedTo.map(String))];

      if (employeeIds.some((id) => !isValidId(id))) {
        return res.status(400).json({
          success: false,
          message: "Invalid assigned employee ID.",
        });
      }

      const employees = await User.find({
        _id: { $in: employeeIds },
        role: "employee",
        isActive: true,
      }).select("_id");

      if (employees.length !== employeeIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more assigned employees are invalid or inactive.",
        });
      }

      visit.assignedTo = employeeIds;
    }

    if (req.body.visitDate !== undefined) {
      const parsedDate = new Date(req.body.visitDate);

      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid visit date.",
        });
      }

      visit.visitDate = parsedDate;
    }

    if (req.body.status !== undefined) {
      const validStatuses = ["Scheduled", "Completed", "Cancelled"];

      if (!validStatuses.includes(req.body.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid site visit status.",
        });
      }

      visit.status = req.body.status;
      visit.completedAt =
        req.body.status === "Completed" ? new Date() : null;
    }

    await visit.save();

    const updatedVisit = await populateVisit(
      SiteVisit.findById(visit._id)
    );

    return res.status(200).json({
      success: true,
      message: "Site visit updated successfully.",
      visit: updatedVisit,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/site-visits/:id (admin only)
const deleteSiteVisit = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid site visit ID.",
      });
    }

    const visit = await SiteVisit.findByIdAndDelete(req.params.id);

    if (!visit) {
      return res.status(404).json({
        success: false,
        message: "Site visit not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Site visit deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllSiteVisits,
  getSiteVisitById,
  createSiteVisit,
  updateSiteVisit,
  deleteSiteVisit,
};
