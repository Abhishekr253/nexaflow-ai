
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
    {
        _id: true,
    }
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
    {
        _id: true,
    }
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

        notes: {
            type: [noteSchema],
            default: [],
        },

        activities: {
            type: [activitySchema],
            default: [],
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
