
const Lead = require('../models/Lead');

const getAnalytics = async (req, res) => {
    try {
        // Fetch all leads for analytics
        const leads = await Lead.find().lean();

        const totalLeads = leads.length;

        // 1. Priority distribution
        const priorityDistribution = {
            High: 0,
            Medium: 0,
            Low: 0,
            Unclassified: 0,
        };

        // 2. Category distribution
        const categoryDistribution = {};

        // 3. Customer intent distribution
        const intentDistribution = {
            'Ready to discuss': 0,
            Researching: 0,
            Unclear: 0,
        };

        // 4. Classification status
        let classified = 0;
        let unclassified = 0;

        leads.forEach((lead) => {
            // Priority
            if (priorityDistribution[lead.priority] !== undefined) {
                priorityDistribution[lead.priority]++;
            } else {
                priorityDistribution.Unclassified++;
            }

            // Category
            const category = lead.category || 'Unclassified';
            categoryDistribution[category] =
                (categoryDistribution[category] || 0) + 1;

            // Customer intent
            const intent = lead.customerIntent || 'Unclear';

            if (intentDistribution[intent] !== undefined) {
                intentDistribution[intent]++;
            } else {
                intentDistribution.Unclear++;
            }

            // Classification
            if (lead.category && lead.priority) {
                classified++;
            } else {
                unclassified++;
            }
        });

        
// 5. Lead creation trend (last 7 days - India timezone)
const leadTrends = [];

// Get today's date in Asia/Kolkata
const indiaToday = new Date(
    Date.now() + (5 * 60 + 30) * 60 * 1000
);

for (let i = 6; i >= 0; i--) {
    // Calculate the calendar date using UTC methods
    const dayStartUtc = Date.UTC(
        indiaToday.getUTCFullYear(),
        indiaToday.getUTCMonth(),
        indiaToday.getUTCDate() - i
    );

    // Convert India midnight into an actual timestamp
    const dayStart = dayStartUtc - (5 * 60 + 30) * 60 * 1000;
    const nextDayStart = dayStart + 24 * 60 * 60 * 1000;

    const count = leads.filter((lead) => {
        const createdAt = lead.createdAt
            ? new Date(lead.createdAt)
            : lead._id.getTimestamp();

        const timestamp = createdAt.getTime();

        return timestamp >= dayStart && timestamp < nextDayStart;
    }).length;

    leadTrends.push({
        date: new Date(dayStartUtc).toISOString().split('T')[0],
        count,
    });
}


        res.status(200).json({
            success: true,
            analytics: {
                totalLeads,
                priorityDistribution,
                categoryDistribution,
                intentDistribution,
                classification: {
                    classified,
                    unclassified,
                },
                leadTrends,
            },
        });

    } catch (error) {
        console.error('Error fetching analytics:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch analytics data',
        });
    }
};

module.exports = {
    getAnalytics,
};
