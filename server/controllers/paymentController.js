
const mongoose = require("mongoose");
const Payment = require("../models/Payment");
const Project = require("../models/Project");

// Get all payments
const getAllPayments = async (req, res) => {
  try {
    const { project, status, search } = req.query;

    const filter = {};

    if (project && mongoose.Types.ObjectId.isValid(project)) {
      filter.project = project;
    }

    if (status) {
      filter.status = status;
    }

    let payments = await Payment.find(filter)
      .populate({
        path: "project",
        select: "projectName projectType estimatedBudget lead",
        populate: {
          path: "lead",
          select: "customerName email phone",
        },
      })
      .populate("receivedBy", "name email")
      .sort({ paymentDate: -1, createdAt: -1 });

    if (search) {
      const term = search.toLowerCase();

      payments = payments.filter((payment) => {
        const projectName = payment.project?.projectName || "";
        const customerName =
          payment.project?.lead?.customerName || "";
        const referenceNumber = payment.referenceNumber || "";

        return (
          projectName.toLowerCase().includes(term) ||
          customerName.toLowerCase().includes(term) ||
          referenceNumber.toLowerCase().includes(term)
        );
      });
    }

    res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get payment by ID
const getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate({
        path: "project",
        select: "projectName projectType estimatedBudget lead",
        populate: {
          path: "lead",
          select: "customerName email phone",
        },
      })
      .populate("receivedBy", "name email");

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found.",
      });
    }

    res.status(200).json({
      success: true,
      payment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Create payment
const createPayment = async (req, res) => {
  try {
    const {
      project,
      amount,
      paymentDate,
      paymentMethod,
      referenceNumber,
      status,
      notes,
    } = req.body;

    if (!project || !mongoose.Types.ObjectId.isValid(project)) {
      return res.status(400).json({
        success: false,
        message: "A valid project is required.",
      });
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Payment amount must be greater than zero.",
      });
    }

    const existingProject = await Project.findById(project);

    if (!existingProject) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const validMethods = [
      "Cash",
      "Bank Transfer",
      "UPI",
      "Cheque",
      "Other",
    ];

    const validStatuses = ["Completed", "Pending", "Failed"];

    if (paymentMethod && !validMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method.",
      });
    }

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status.",
      });
    }

    const parsedDate = paymentDate
      ? new Date(paymentDate)
      : new Date();

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment date.",
      });
    }

    const payment = await Payment.create({
      project,
      amount: numericAmount,
      paymentDate: parsedDate,
      paymentMethod: paymentMethod || "Other",
      referenceNumber: referenceNumber || "",
      status: status || "Completed",
      notes: notes || "",
      receivedBy: req.user._id,
    });

    const populatedPayment = await Payment.findById(payment._id)
      .populate({
        path: "project",
        select: "projectName projectType estimatedBudget lead",
        populate: {
          path: "lead",
          select: "customerName email phone",
        },
      })
      .populate("receivedBy", "name email");

    res.status(201).json({
      success: true,
      message: "Payment recorded successfully.",
      payment: populatedPayment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update payment
const updatePayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found.",
      });
    }

    const allowedFields = [
      "amount",
      "paymentDate",
      "paymentMethod",
      "referenceNumber",
      "status",
      "notes",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        payment[field] = req.body[field];
      }
    }

    if (
      !Number.isFinite(Number(payment.amount)) ||
      Number(payment.amount) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment amount must be greater than zero.",
      });
    }

    if (
      payment.paymentDate &&
      Number.isNaN(new Date(payment.paymentDate).getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment date.",
      });
    }

    await payment.save();

    const updatedPayment = await Payment.findById(payment._id)
      .populate({
        path: "project",
        select: "projectName projectType estimatedBudget lead",
        populate: {
          path: "lead",
          select: "customerName email phone",
        },
      })
      .populate("receivedBy", "name email");

    res.status(200).json({
      success: true,
      message: "Payment updated successfully.",
      payment: updatedPayment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete payment
const deletePayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found.",
      });
    }

    await payment.deleteOne();

    res.status(200).json({
      success: true,
      message: "Payment deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getAllPayments,
  getPaymentById,
  createPayment,
  updatePayment,
  deletePayment,
};
