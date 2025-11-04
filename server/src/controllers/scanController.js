const scanService = require("../services/scanService");

/**
 * Controller for handling scan-related HTTP requests
 * Validates input, calls service layer, and returns appropriate responses
 */
class ScanController {
    /**
     * POST /api/scans - Receive and process scan data from Pi
     */
    async createScan(req, res) {
        try {
            const { timestamp, readings } = req.body;
            const endpointId = req.endpoint.id;

            // Validation
            if (!timestamp) {
                return res.status(400).json({
                    error: "Missing required field: timestamp",
                });
            }

            if (!readings || !Array.isArray(readings)) {
                return res.status(400).json({
                    error: "Missing required field: readings array",
                });
            }

            if (readings.length === 0) {
                return res.status(400).json({
                    error: "Readings array cannot be empty",
                });
            }

            // Validate each reading has required fields
            for (let i = 0; i < readings.length; i++) {
                const reading = readings[i];
                if (!reading.mac || !reading.rssi || !reading.localTime) {
                    return res.status(400).json({
                        error: `Reading at index ${i} is missing required fields (mac, rssi, localTime)`,
                    });
                }
            }

            // Process scan
            const scan = await scanService.processScan(
                endpointId,
                timestamp,
                readings
            );

            res.status(201).json(scan);
        } catch (error) {
            console.error("Error creating scan:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }

    /**
     * GET /api/scans/:id - Get scan by ID
     */
    async getScanById(req, res) {
        try {
            const { id } = req.params;
            const scanId = parseInt(id);

            if (isNaN(scanId)) {
                return res.status(400).json({ error: "Invalid scan ID" });
            }

            const scan = await scanService.getScanById(scanId);

            if (!scan) {
                return res.status(404).json({ error: "Scan not found" });
            }

            res.json(scan);
        } catch (error) {
            console.error("Error fetching scan:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }

    /**
     * GET /api/scans/endpoint/:endpointId - Get recent scans for an endpoint
     */
    async getRecentScansForEndpoint(req, res) {
        try {
            const { endpointId } = req.params;
            const parsedEndpointId = parseInt(endpointId);
            const limit = req.query.limit ? parseInt(req.query.limit) : 10;

            if (isNaN(parsedEndpointId)) {
                return res.status(400).json({ error: "Invalid endpoint ID" });
            }

            if (isNaN(limit) || limit < 1 || limit > 100) {
                return res
                    .status(400)
                    .json({ error: "Limit must be between 1 and 100" });
            }

            const scans = await scanService.getRecentScans(
                parsedEndpointId,
                limit
            );

            res.json(scans);
        } catch (error) {
            console.error("Error fetching scans:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }

    /**
     * GET /api/scans - Get scans within a time range
     */
    async getScansByTimeRange(req, res) {
        try {
            const { startTime, endTime } = req.query;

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

            const scans = await scanService.getScansByTimeRange(start, end);

            res.json(scans);
        } catch (error) {
            console.error("Error fetching scans by time range:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }
}

module.exports = new ScanController();
