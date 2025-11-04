const express = require("express");
const router = express.Router();
const scanController = require("../controllers/scanController");
const { apiKeyAuth } = require("../middleware/apiKeyAuth");

// POST /api/scans - Pi sends scan data (requires API key)
router.post("/", apiKeyAuth, scanController.createScan);

// GET /api/scans/:id - Get specific scan by ID
router.get("/:id", scanController.getScanById);

// GET /api/scans/endpoint/:endpointId - Get recent scans for an endpoint
router.get("/endpoint/:endpointId", scanController.getRecentScansForEndpoint);

// GET /api/scans - Get scans within time range (query params: startTime, endTime)
router.get("/", scanController.getScansByTimeRange);

module.exports = router;
