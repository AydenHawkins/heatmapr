const express = require("express");
const router = express.Router();
const positionController = require("../controllers/positionController");

// GET /api/positions/latest - Get latest position for each device
router.get("/latest", positionController.getLatestPositions);

// GET /api/positions/heatmap - Get density grid for heatmap
router.get("/heatmap", positionController.getHeatmapData);

// GET /api/positions/device/:mac - Get history for specific device
router.get("/device/:mac", positionController.getPositionHistory);

// GET /api/positions - Get positions by time range
router.get("/", positionController.getPositionsByTimeRange);

module.exports = router;
