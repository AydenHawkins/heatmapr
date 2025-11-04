const positionService = require("../services/positionService");

/**
 * Controller for handling position-related HTTP requests
 * Provides endpoints for frontend to fetch device positions
 */
class PositionController {
    /**
     * GET /api/positions/latest - Get latest positions for all devices
     */
    async getLatestPositions(req, res) {
        try {
            const withinSeconds = req.query.within
                ? parseInt(req.query.within)
                : 60;
            const minConfidence = req.query.minConfidence
                ? parseFloat(req.query.minConfidence)
                : 0.3;

            if (isNaN(withinSeconds) || withinSeconds < 1) {
                return res
                    .status(400)
                    .json({ error: "Invalid 'within' parameter" });
            }

            if (
                isNaN(minConfidence) ||
                minConfidence < 0 ||
                minConfidence > 1
            ) {
                return res
                    .status(400)
                    .json({ error: "minConfidence must be between 0 and 1" });
            }

            const positions = await positionService.getLatestPositions(
                withinSeconds,
                minConfidence
            );

            res.json({
                count: positions.length,
                positions,
            });
        } catch (error) {
            console.error("Error fetching latest positions:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }

    /**
     * GET /api/positions/device/:mac - Get position history for specific device
     */
    async getPositionHistory(req, res) {
        try {
            const { mac } = req.params;
            const limit = req.query.limit ? parseInt(req.query.limit) : 100;

            if (!mac) {
                return res
                    .status(400)
                    .json({ error: "MAC address is required" });
            }

            if (isNaN(limit) || limit < 1 || limit > 1000) {
                return res
                    .status(400)
                    .json({ error: "Limit must be between 1 and 1000" });
            }

            const positions = await positionService.getPositionHistory(
                mac,
                limit
            );

            res.json({
                mac,
                count: positions.length,
                positions,
            });
        } catch (error) {
            console.error("Error fetching position history:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }

    /**
     * GET /api/positions - Get positions within time range
     */
    async getPositionsByTimeRange(req, res) {
        try {
            const { startTime, endTime, mac } = req.query;

            if (!startTime || !endTime) {
                return res.status(400).json({
                    error: "startTime and endTime query parameters are required",
                });
            }

            const start = new Date(startTime);
            const end = new Date(endTime);

            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                return res.status(400).json({
                    error: "Invalid date format for startTime or endTime",
                });
            }

            if (start >= end) {
                return res.status(400).json({
                    error: "startTime must be before endTime",
                });
            }

            const positions = await positionService.getPositionsByTimeRange(
                start,
                end,
                mac || null
            );

            res.json({
                count: positions.length,
                startTime: start.toISOString(),
                endTime: end.toISOString(),
                positions,
            });
        } catch (error) {
            console.error("Error fetching positions by time range:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }

    /**
     * GET /api/positions/heatmap - Get device density grid for heatmap visualization
     */
    async getHeatmapData(req, res) {
        try {
            const gridSize = req.query.gridSize
                ? parseFloat(req.query.gridSize)
                : 1.0;
            const withinSeconds = req.query.within
                ? parseInt(req.query.within)
                : 60;

            if (isNaN(gridSize) || gridSize <= 0) {
                return res
                    .status(400)
                    .json({ error: "gridSize must be a positive number" });
            }

            if (isNaN(withinSeconds) || withinSeconds < 1) {
                return res
                    .status(400)
                    .json({ error: "Invalid 'within' parameter" });
            }

            const grid = await positionService.getDeviceDensityGrid(
                gridSize,
                withinSeconds
            );

            res.json({
                gridSize,
                withinSeconds,
                cells: grid,
            });
        } catch (error) {
            console.error("Error generating heatmap data:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }
}

module.exports = new PositionController();
