const express = require('express');
const router = express.Router();
const { getEndpointStatus } = require('../controllers/endpointController');
const { ingestScan } = require('../controllers/scanController');

router.get('/status', getEndpointStatus);
// consider including router param for endpoint id in future
router.post('/scan', ingestScan);

module.exports = router;


