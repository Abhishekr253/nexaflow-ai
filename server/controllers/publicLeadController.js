const axios = require('axios');

const attempts = new Map();

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const submitPublicLead = async (req, res) => {
  try {
    const {
      customerName,
      email,
      phone = '',
      requirement,
      website = '',
    } = req.body || {};

    // Honeypot: silently accept bot submissions without forwarding them.
    if (typeof website === 'string' && website.trim()) {
      return res.status(202).json({
        success: true,
        message: 'Your enquiry has been received.',
      });
    }

    // Basic per-IP submission limit.
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const previous = attempts.get(ip);

    if (!previous || now - previous.start > WINDOW_MS) {
      attempts.set(ip, { start: now, count: 1 });
    } else {
      if (previous.count >= MAX_ATTEMPTS) {
        return res.status(429).json({
          success: false,
          message: 'Too many submissions. Please try again later.',
        });
      }

      previous.count += 1;
    }

    const name =
      typeof customerName === 'string' ? customerName.trim() : '';
    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedPhone =
      typeof phone === 'string' ? phone.trim() : '';
    const message =
      typeof requirement === 'string' ? requirement.trim() : '';

    if (!name || !normalizedEmail || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and requirement are required.',
      });
    }

    if (name.length > 100 || message.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Please check the length of your submitted details.',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
        normalizedEmail.length > 254) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (
      normalizedPhone.length > 30 ||
      (normalizedPhone &&
        !/^[+]?[0-9\s().-]{7,25}$/.test(normalizedPhone))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid phone number.',
      });
    }

    const webhookUrl = process.env.N8N_WEBHOOK_URL;

    if (!webhookUrl) {
      return res.status(503).json({
        success: false,
        message: 'Lead submission is temporarily unavailable.',
      });
    }

    const payload = {
      event: 'lead.created',
      message: 'New enquiry from Nova Digital Solutions',
      source: 'Nova Digital Solutions Website',
      timestamp: new Date().toISOString(),
      customer: {
        name,
        email: normalizedEmail,
        phone: normalizedPhone,
      },
      requirement: message,
    };

    await axios.post(webhookUrl, payload, {
      timeout: 20000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    return res.status(202).json({
      success: true,
      message: 'Your enquiry has been submitted successfully.',
    });
  } catch (error) {
    console.error(
      'Public lead submission failed:',
      error.response?.status || error.code || error.message
    );

    return res.status(502).json({
      success: false,
      message: 'Unable to submit your enquiry right now. Please try again.',
    });
  }
};

module.exports = { submitPublicLead };
