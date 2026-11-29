
  const Lead = require('../models/Lead');


const addActivity = (lead, type, description) => {
  lead.activities.push({
    type,
    description,
  });
};


  // Get all leads
  const getAllLeads = async (req, res) => {
    try {
      const leads = await Lead.find().sort({ _id: -1 });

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
      const lead = await Lead.findById(req.params.id);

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

      res.status(400).json({
        success: false,
        message: 'Invalid lead ID',
      });
    }
  };


  const addLeadNote = async (req, res) => {
      try {
          const { content } = req.body;

          if (!content || typeof content !== 'string' || !content.trim()) {
              return res.status(400).json({
                  success: false,
                  message: 'Note content is required',
              });
          }

          const lead = await Lead.findById(req.params.id);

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
          const lead = await Lead.findById(req.params.id).select('notes');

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
    const lead = await Lead.findById(req.params.id).select('activities');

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
    const allowedFields = [
      'customerName',
      'email',
      'phone',
      'requirement',
      'category',
    ];

    const updates = {};
    const changedFields = [];

    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        const newValue =
          typeof req.body[field] === 'string'
            ? req.body[field].trim()
            : req.body[field];

        if (lead[field] !== newValue) {
          updates[field] = newValue;
          changedFields.push(field);
        }
      }
    });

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

    res.status(200).json({
      success: true,
      message: 'Lead details updated successfully',
      lead,
    });
  } catch (error) {
    console.error('Error updating lead:', error);

    res.status(500).json({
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

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead status',
      });
    }

    const lead = await Lead.findById(req.params.id);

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
        const { assignedTo } = req.body;

        if (typeof assignedTo !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Assigned team member must be a valid name',
            });
        }

        const lead = await Lead.findById(req.params.id);

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: 'Lead not found',
            });
        }

        const previousAssignee = lead.assignedTo || '';
        const newAssignee = assignedTo.trim();

        if (previousAssignee === newAssignee) {
            return res.status(200).json({
                success: true,
                message: 'Lead is already assigned to this member',
                lead,
            });
        }

        lead.assignedTo = newAssignee;

        addActivity(
            lead,
            'lead_assigned',
            newAssignee
                ? `Lead assigned to ${newAssignee}${previousAssignee ? ` (previously assigned to ${previousAssignee})` : ''}.`
                : `Lead assignment removed${previousAssignee ? ` from ${previousAssignee}` : ''}.`
        );

        await lead.save();

        res.status(200).json({
            success: true,
            message: 'Lead assignment updated successfully',
            lead,
        });
    } catch (error) {
        console.error('Error assigning lead:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to update lead assignment',
        });
    }
};



// Delete a lead
const deleteLead = async (req, res) => {
  try {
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
  } catch (error) {
    console.error("Error deleting lead:", error);

    res.status(400).json({
      success: false,
      message: "Invalid lead ID or unable to delete lead",
    });
  }
};



  // Get lead statistics
  const getLeadStats = async (req, res) => {
    try {
      const stats = await Lead.aggregate([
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
