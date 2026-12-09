const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const User = require('../models/User');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// Restrict employees to leads assigned to their account.
const getLeadAccessFilter = (req) => {
  if (req.user.role === 'employee') {
    return {
      assignedUser: req.user._id,
    };
  }

  return {};
};

// Find a lead only if the current user has permission to access it.
const findAccessibleLead = (id, req) => {
  return Lead.findOne({
    _id: id,
    ...getLeadAccessFilter(req),
  });
};

const addActivity = (lead, type, description) => {
  lead.activities.push({
    type,
    description,
  });
};


  // Get all leads
  const getAllLeads = async (req, res) => {
    try {
      const leads = await Lead.find(getLeadAccessFilter(req)).sort({ _id: -1 });

      res.status(200).json({
        success: true,
        count: leads.length,
        leads,
      });
    } catch (error) {
      console.error('Error fetching leads:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to fetch leads',
      });
    }
  };

  // Get a single lead
  const getLeadById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead ID',
      });
    }

    const lead = await findAccessibleLead(req.params.id, req);

      if (!lead) {
        return res.status(404).json({
          success: false,
          message: 'Lead not found',
        });
      }

      res.status(200).json({
        success: true,
        lead,
      });
      } catch (error) {
    console.error('Error fetching lead:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch lead',
    });
  }
};


  const addLeadNote = async (req, res) => {
      try {

        if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({
        success: false,
        message: 'Invalid lead ID',
    });
}
          const { content } = req.body;

          if (!content || typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({
        success: false,
        message: 'Note content is required',
    });
}

if (content.trim().length > 3000) {
    return res.status(400).json({
        success: false,
        message: 'Note cannot exceed 3000 characters',
    });
}

          const lead = await findAccessibleLead(req.params.id, req);

          if (!lead) {
              return res.status(404).json({
                  success: false,
                  message: 'Lead not found',
              });
          }

          lead.notes.push({
    content: content.trim(),
});

addActivity(
    lead,
    'note_added',
    'A new note was added to this lead.'
);

await lead.save();

          res.status(201).json({
              success: true,
              message: 'Note added successfully',
              notes: lead.notes,
          });
      } catch (error) {
          console.error('Error adding lead note:', error);

          res.status(500).json({
              success: false,
              message: 'Failed to add lead note',
          });
      }
  };

  const getLeadNotes = async (req, res) => {
      try {

        if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({
        success: false,
        message: 'Invalid lead ID',
    });
}
          const lead = await findAccessibleLead(req.params.id, req).select('notes');

          if (!lead) {
              return res.status(404).json({
                  success: false,
                  message: 'Lead not found',
              });
          }

          res.status(200).json({
              success: true,
              notes: lead.notes || [],
          });
      } catch (error) {
          console.error('Error fetching lead notes:', error);

          res.status(500).json({
              success: false,
              message: 'Failed to fetch lead notes',
          });
      }
  };


const getLeadActivities = async (req, res) => {
  try {

        if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead ID',
      });
    }
    const lead = await findAccessibleLead(req.params.id, req).select('activities');

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    const activities = [...(lead.activities || [])].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });
  } catch (error) {
    console.error('Error fetching lead activities:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch lead activities',
    });
  }
};



  // Update lead details


const updateLead = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid lead ID',
            });
        }

        const allowedStringFields = [
            'customerName',
            'email',
            'phone',
            'requirement',
            'category',
            'projectType',
            'propertyType',
            'projectLocation',
            'timeline',
            'leadSource',
        ];

        const allowedNumberFields = [
            'propertyArea',
            'budgetMin',
            'budgetMax',
        ];

        const allowedCategories = [
            '',
            'Website Development',
            'Ecommerce',
            'CRM',
            'ERP',
            'Mobile App',
            'Other',
        ];

        const allowedProjectTypes = [
            '',
            'Construction',
            'Interior Design',
            'Renovation',
            'Commercial Fit-out',
            'Other',
        ];

        const allowedPropertyTypes = [
            '',
            'Apartment',
            'Villa',
            'Independent House',
            'Office',
            'Commercial Building',
            'Retail Space',
            'Other',
        ];

        const allowedLeadSources = [
            '',
            'Website',
            'Referral',
            'WhatsApp',
            'Phone Call',
            'Social Media',
            'Advertisement',
            'Walk-in',
            'Other',
        ];

        const lead = await findAccessibleLead(req.params.id, req);

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: 'Lead not found',
            });
        }

        const updates = {};
        const changedFields = [];

        for (const field of allowedStringFields) {
            if (req.body[field] === undefined) continue;

            if (typeof req.body[field] !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: `${field} must be a string`,
                });
            }

            const value = req.body[field].trim();

            if (
                ['customerName', 'email', 'requirement'].includes(field) &&
                !value
            ) {
                return res.status(400).json({
                    success: false,
                    message: `${field} cannot be empty`,
                });
            }

            if (
                field === 'email' &&
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Please provide a valid email address',
                });
            }

            if (
                field === 'category' &&
                !allowedCategories.includes(value)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid lead category',
                });
            }

            if (
                field === 'projectType' &&
                !allowedProjectTypes.includes(value)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid project type',
                });
            }

            if (
                field === 'propertyType' &&
                !allowedPropertyTypes.includes(value)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid property type',
                });
            }

            if (
                field === 'leadSource' &&
                !allowedLeadSources.includes(value)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid lead source',
                });
            }

            const currentValue = lead[field] ?? '';

            if (String(currentValue).trim() !== value) {
                updates[field] = value;
                changedFields.push(field);
            }
        }

        for (const field of allowedNumberFields) {
            if (req.body[field] === undefined) continue;

            const rawValue = req.body[field];

            const value =
                rawValue === null || rawValue === ''
                    ? null
                    : Number(rawValue);

            if (
                value !== null &&
                (!Number.isFinite(value) || value < 0)
            ) {
                return res.status(400).json({
                    success: false,
                    message: `${field} must be a valid non-negative number`,
                });
            }

            const currentValue = lead[field] ?? null;

            if (currentValue !== value) {
                updates[field] = value;
                changedFields.push(field);
            }
        }

        const finalBudgetMin =
            updates.budgetMin !== undefined
                ? updates.budgetMin
                : lead.budgetMin;

        const finalBudgetMax =
            updates.budgetMax !== undefined
                ? updates.budgetMax
                : lead.budgetMax;

        if (
            finalBudgetMin != null &&
            finalBudgetMax != null &&
            finalBudgetMin > finalBudgetMax
        ) {
            return res.status(400).json({
                success: false,
                message: 'Minimum budget cannot exceed maximum budget',
            });
        }

        if (changedFields.length === 0) {
            return res.status(200).json({
                success: true,
                message: 'No changes detected',
                lead,
            });
        }

        Object.entries(updates).forEach(([field, value]) => {
            lead[field] = value;
        });

        addActivity(
            lead,
            'details_updated',
            `Lead details updated: ${changedFields.join(', ')}.`
        );

        await lead.save();

        return res.status(200).json({
            success: true,
            message: 'Lead details updated successfully',
            lead,
        });
    } catch (error) {
        console.error('Error updating lead:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to update lead details',
        });
    }
};




  // Update lead status

const updateLeadStatus = async (req, res) => {
  try {
    const allowedStatuses = [
      'New',
      'Contacted',
      'Qualified',
      'Proposal',
      'Won',
      'Lost',
    ];

    const { status } = req.body;

        if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead ID',
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead status',
      });
    }

    const lead = await findAccessibleLead(req.params.id, req);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    const previousStatus = lead.status || 'New';

    if (previousStatus === status) {
      return res.status(200).json({
        success: true,
        message: 'Lead status is already up to date',
        lead,
      });
    }

    lead.status = status;

    addActivity(
      lead,
      'status_changed',
      `Lead status changed from ${previousStatus} to ${status}.`
    );

    await lead.save();

    res.status(200).json({
      success: true,
      message: 'Lead status updated successfully',
      lead,
    });
  } catch (error) {
    console.error('Error updating lead status:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to update lead status',
    });
  }
};


const assignLead = async (req, res) => {
  try {
    const { assignedUser } = req.body;

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead ID',
      });
    }

    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    let employee = null;

    // Empty or null assignedUser removes the assignment.
    if (assignedUser !== null && assignedUser !== '') {
      if (!assignedUser || !isValidObjectId(assignedUser)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid employee ID',
        });
      }

      employee = await User.findOne({
        _id: assignedUser,
        role: 'employee',
        isActive: true,
      }).select('name');

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Active employee not found',
        });
      }
    }

    const previousAssignee = lead.assignedTo || '';
    const previousUserId = lead.assignedUser
      ? lead.assignedUser.toString()
      : '';

    const newAssignee = employee ? employee.name : '';
    const newUserId = employee ? employee._id.toString() : '';

    if (
      previousUserId === newUserId &&
      previousAssignee === newAssignee
    ) {
      return res.status(200).json({
        success: true,
        message: 'Lead is already assigned to this member',
        lead,
      });
    }

    lead.assignedUser = employee ? employee._id : null;
    lead.assignedTo = newAssignee;

    addActivity(
      lead,
      'lead_assigned',
      newAssignee
        ? `Lead assigned to ${newAssignee}${previousAssignee ? ` (previously assigned to ${previousAssignee})` : ''}.`
        : `Lead assignment removed${previousAssignee ? ` from ${previousAssignee}` : ''}.`
    );

    await lead.save();

    return res.status(200).json({
      success: true,
      message: 'Lead assignment updated successfully',
      lead,
    });
  } catch (error) {
    console.error('Error assigning lead:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to update lead assignment',
    });
  }
};



// Delete a lead
const deleteLead = async (req, res) => {
  try {

        if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lead ID",
      });
    }
    const lead = await Lead.findByIdAndDelete(req.params.id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Lead deleted successfully",
      deletedLeadId: lead._id,
    });
  }   catch (error) {
    console.error("Error deleting lead:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete lead",
    });
  }
  };



  // Get lead statistics
  const getLeadStats = async (req, res) => {
    try {
      const stats = await Lead.aggregate([
  ...(req.user.role === 'employee'
    ? [{ $match: { assignedUser: new mongoose.Types.ObjectId(req.user._id) } }]
    : []),
  {
    $group: {
      _id: '$priority',
      count: { $sum: 1 },
    },
  },
]);

      const result = {
        totalLeads: 0,
        high: 0,
        medium: 0,
        low: 0,
        unclassified: 0,
      };

      stats.forEach((item) => {
        result.totalLeads += item.count;

        if (item._id === 'High') result.high = item.count;
        else if (item._id === 'Medium') result.medium = item.count;
        else if (item._id === 'Low') result.low = item.count;
        else result.unclassified += item.count;
      });

      res.status(200).json({
        success: true,
        stats: result,
      });
    } catch (error) {
      console.error('Error fetching lead stats:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to fetch lead statistics',
      });
    }
  };

  module.exports = {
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
  };
