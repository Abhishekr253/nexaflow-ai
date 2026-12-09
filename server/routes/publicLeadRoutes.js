const express = require('express');
const router = express.Router();

const {
  submitPublicLead,
} = require('../controllers/publicLeadController');

router.post('/', submitPublicLead);

module.exports = router;
