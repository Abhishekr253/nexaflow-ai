
const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
    {
        content: {
            type: String,
            required: true,
            trim: true,
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: true }
);

const activitySchema = new mongoose.Schema(
    {
        type: {
            type: String,
            required: true,
        },
        description: {
            type: String,
            required: true,
            trim: true,
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: true }
);

const leadSchema = new mongoose.Schema(
    {
        status: {
            type: String,
            enum: [
                'New',
                'Contacted',
                'Qualified',
                'Proposal',
                'Won',
                'Lost',
            ],
            default: 'New',
        },

        // Lead assignment
        assignedTo: {
            type: String,
            default: '',
            trim: true,
        },

        assignedUser: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
            index: true,
        },

        // Construction and interior design details
        projectType: {
            type: String,
            enum: [
                '',
                'Construction',
                'Interior Design',
                'Renovation',
                'Commercial Fit-out',
                'Other',
            ],
            default: '',
        },

        propertyType: {
            type: String,
            enum: [
                '',
                'Apartment',
                'Villa',
                'Independent House',
                'Office',
                'Commercial Building',
                'Retail Space',
                'Other',
            ],
            default: '',
        },

        projectLocation: {
            type: String,
            trim: true,
            default: '',
        },

        propertyArea: {
            type: Number,
            min: 0,
            default: null,
        },

        budgetMin: {
            type: Number,
            min: 0,
            default: null,
        },

        budgetMax: {
            type: Number,
            min: 0,
            default: null,
        },

        timeline: {
            type: String,
            trim: true,
            default: '',
        },

        leadSource: {
            type: String,
            enum: [
                '',
                'Website',
                'Referral',
                'WhatsApp',
                'Phone Call',
                'Social Media',
                'Advertisement',
                'Walk-in',
                'Other',
            ],
            default: '',
        },

        // Notes and activity history
        notes: {
            type: [noteSchema],
            default: [],
        },

        activities: {
            type: [activitySchema],
            default: [],
        },

        // AI Lead Agent fields
        leadScore: {
            type: Number,
            min: 0,
            max: 100,
            default: null,
        },

        buyingIntent: {
            type: String,
            enum: ['High', 'Medium', 'Low'],
            default: null,
        },

        qualificationStatus: {
            type: String,
            enum: ['Qualified', 'Needs Information', 'Unqualified'],
            default: null,
        },

        missingInformation: {
            type: [String],
            default: [],
        },

        recommendedAction: {
            type: String,
            default: '',
            trim: true,
        },

        aiReplySentAt: {
            type: Date,
            default: null,
        },
    },
    {
        strict: false,
        collection: 'leads',
    }
);

const Lead = mongoose.model('Lead', leadSchema);

module.exports = Lead;
