const express = require('express');
const router = express.Router();
const { getEndpointStatus } = require('../controllers/endpointController');

router.get('/status', getEndpointStatus);

module.exports = router;

