
const mongoose = require("mongoose");
const Quotation = require("../models/Quotation");
const Project = require("../models/Project");

const roundAmount = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const calculateTotals = (items, discount = 0, taxRate = 0) => {
  const subtotal = roundAmount(
    items.reduce((total, item) => {
      return total + item.quantity * item.unitPrice;
    }, 0)
  );

  const safeDiscount = Number(discount);
  const safeTaxRate = Number(taxRate);

  if (
    !Number.isFinite(safeDiscount) ||
    safeDiscount < 0 ||
    safeDiscount > subtotal
  ) {
    throw new Error("Discount must be between 0 and the subtotal.");
  }

  if (
    !Number.isFinite(safeTaxRate) ||
    safeTaxRate < 0 ||
    safeTaxRate > 100
  ) {
    throw new Error("Tax rate must be between 0 and 100.");
  }

  const taxableAmount = roundAmount(subtotal - safeDiscount);
  const taxAmount = roundAmount(taxableAmount * (safeTaxRate / 100));
  const totalAmount = roundAmount(taxableAmount + taxAmount);

  return {
    subtotal,
    discount: safeDiscount,
    taxRate: safeTaxRate,
    taxAmount,
    totalAmount,
  };
};

const normalizeItems = (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one quotation item is required.");
  }

  return items.map((item) => {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);

    if (
      !item.description ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(unitPrice) ||
      unitPrice < 0
    ) {
      throw new Error("Please provide valid quotation item details.");
    }

    return {
      description: item.description.trim(),
      quantity,
      unit: item.unit || "Nos",
      unitPrice,
      amount: roundAmount(quantity * unitPrice),
    };
  });
};

// @desc    Get all quotations
// @route   GET /api/quotations
// @access  Admin
const getAllQuotations = async (req, res) => {
  try {
    const { project, status, search } = req.query;

    const filter = {};

    if (project) {
      if (!mongoose.isValidObjectId(project)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project ID.",
        });
      }

      filter.project = project;
    }

    if (status) {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { quotationNumber: { $regex: search, $options: "i" } },
        { title: { $regex: search, $options: "i" } },
      ];
    }

    const quotations = await Quotation.find(filter)
      .populate({
        path: "project",
        select: "projectName status projectType lead",
        populate: {
          path: "lead",
          select: "customerName email phone",
        },
      })
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: quotations.length,
      quotations,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch quotations.",
      error: error.message,
    });
  }
};

// @desc    Get quotation by ID
// @route   GET /api/quotations/:id
// @access  Admin
const getQuotationById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quotation ID.",
      });
    }

    const quotation = await Quotation.findById(req.params.id)
      .populate({
        path: "project",
        select: "projectName status projectType lead",
        populate: {
          path: "lead",
          select: "customerName email phone projectLocation",
        },
      })
      .populate("createdBy", "name email");

    if (!quotation) {
      return res.status(404).json({
        success: false,
        message: "Quotation not found.",
      });
    }

    res.status(200).json({
      success: true,
      quotation,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch quotation.",
      error: error.message,
    });
  }
};

// @desc    Create quotation
// @route   POST /api/quotations
// @access  Admin
const createQuotation = async (req, res) => {
  try {
    const {
      project,
      title,
      items,
      discount = 0,
      taxRate = 0,
      validUntil,
      notes,
      termsAndConditions,
    } = req.body;

    if (!project || !mongoose.isValidObjectId(project)) {
      return res.status(400).json({
        success: false,
        message: "A valid project is required.",
      });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Quotation title is required.",
      });
    }

    const existingProject = await Project.findById(project);

    if (!existingProject) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const normalizedItems = normalizeItems(items);
    const totals = calculateTotals(normalizedItems, discount, taxRate);

    let parsedValidUntil = null;

    if (validUntil) {
      parsedValidUntil = new Date(validUntil);

      if (Number.isNaN(parsedValidUntil.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid quotation validity date.",
        });
      }
    }

    const quotation = await Quotation.create({
      project,
      quotationNumber: `QT-${Date.now()}`,
      title: title.trim(),
      items: normalizedItems,
      ...totals,
      validUntil: parsedValidUntil,
      notes: notes || "",
      termsAndConditions: termsAndConditions || "",
      createdBy: req.user._id,
    });

    const populatedQuotation = await Quotation.findById(quotation._id)
      .populate("project", "projectName status projectType")
      .populate("createdBy", "name email");

    res.status(201).json({
      success: true,
      message: "Quotation created successfully.",
      quotation: populatedQuotation,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to create quotation.",
    });
  }
};

// @desc    Update quotation
// @route   PUT /api/quotations/:id
// @access  Admin
const updateQuotation = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quotation ID.",
      });
    }

    const quotation = await Quotation.findById(req.params.id);

    if (!quotation) {
      return res.status(404).json({
        success: false,
        message: "Quotation not found.",
      });
    }

    const {
      title,
      items,
      discount,
      taxRate,
      validUntil,
      status,
      notes,
      termsAndConditions,
    } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Quotation title cannot be empty.",
        });
      }

      quotation.title = title.trim();
    }

    if (items !== undefined) {
      quotation.items = normalizeItems(items);
    }

    const nextItems = items !== undefined
      ? quotation.items
      : quotation.items;

    const totals = calculateTotals(
      nextItems,
      discount !== undefined ? discount : quotation.discount,
      taxRate !== undefined ? taxRate : quotation.taxRate
    );

    Object.assign(quotation, totals);

    if (validUntil !== undefined) {
      if (validUntil === null || validUntil === "") {
        quotation.validUntil = null;
      } else {
        const parsedDate = new Date(validUntil);

        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid quotation validity date.",
          });
        }

        quotation.validUntil = parsedDate;
      }
    }

    const allowedStatuses = [
      "Draft",
      "Sent",
      "Accepted",
      "Rejected",
      "Expired",
    ];

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid quotation status.",
        });
      }

      quotation.status = status;
    }

    if (notes !== undefined) {
      quotation.notes = notes;
    }

    if (termsAndConditions !== undefined) {
      quotation.termsAndConditions = termsAndConditions;
    }

    await quotation.save();

    const updatedQuotation = await Quotation.findById(quotation._id)
      .populate("project", "projectName status projectType")
      .populate("createdBy", "name email");

    res.status(200).json({
      success: true,
      message: "Quotation updated successfully.",
      quotation: updatedQuotation,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update quotation.",
    });
  }
};

// @desc    Delete quotation
// @route   DELETE /api/quotations/:id
// @access  Admin
const deleteQuotation = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quotation ID.",
      });
    }

    const quotation = await Quotation.findById(req.params.id);

    if (!quotation) {
      return res.status(404).json({
        success: false,
        message: "Quotation not found.",
      });
    }

    await quotation.deleteOne();

    res.status(200).json({
      success: true,
      message: "Quotation deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete quotation.",
      error: error.message,
    });
  }
};

module.exports = {
  getAllQuotations,
  getQuotationById,
  createQuotation,
  updateQuotation,
  deleteQuotation,
};
