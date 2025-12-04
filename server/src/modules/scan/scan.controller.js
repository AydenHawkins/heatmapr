const scanService = require("./scan.service");

/**
 * Validates MAC address format (XX:XX:XX:XX:XX:XX where X is 0-9 or A-F)
 * @param {string} mac - MAC address to validate
 * @returns {boolean} - True if valid, false otherwise
 */
function isValidMacAddress(mac) {
    if (typeof mac !== "string") {
        return false;
    }
    const macRegex = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;
    return macRegex.test(mac);
}

/**
 * Validates RSSI value is a valid integer
 * @param {any} rssi - RSSI value to validate
 * @returns {boolean} - True if valid integer, false otherwise
 */
function isValidRssi(rssi) {
    if (typeof rssi !== "number") {
        return false;
    }
    if (isNaN(rssi)) {
        return false;
    }
    if (!Number.isInteger(rssi)) {
        return false;
    }
    return true;
}

/**
 * Validates timestamp format (YYYY-MM-DD)
 * @param {any} timestamp - Timestamp to validate
 * @returns {boolean} - True if valid format, false otherwise
 */
function isValidTimestamp(timestamp) {
    if (typeof timestamp !== "string") {
        return false;
    }
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(timestamp)) {
        return false;
    }
    const date = new Date(timestamp);
    return (
        !isNaN(date.getTime()) && timestamp === date.toISOString().split("T")[0]
    );
}

/**
 * Validates localTime format (HH:MM:SS.sssZ or similar ISO time)
 * @param {any} localTime - Local time to validate
 * @returns {boolean} - True if valid format, false otherwise
 */
function isValidLocalTime(localTime) {
    if (typeof localTime !== "string") {
        return false;
    }
    const timeRegex = /^\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    return timeRegex.test(localTime);
}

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

            // Validate timestamp format (YYYY-MM-DD)
            if (!isValidTimestamp(timestamp)) {
                return res.status(400).json({
                    error: "Invalid timestamp format. Expected format: YYYY-MM-DD (e.g., 2025-01-15)",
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

                // Validate MAC address format
                if (!isValidMacAddress(reading.mac)) {
                    return res.status(400).json({
                        error: `Reading at index ${i} has invalid MAC address format. Expected format: XX:XX:XX:XX:XX:XX (e.g., AA:BB:CC:DD:EE:FF)`,
                    });
                }

                // Validate RSSI is a valid integer
                if (!isValidRssi(reading.rssi)) {
                    return res.status(400).json({
                        error: `Reading at index ${i} has invalid RSSI value. RSSI must be an integer (e.g., -50, -70)`,
                    });
                }

                // Validate localTime format (HH:MM:SS.sssZ)
                if (!isValidLocalTime(reading.localTime)) {
                    return res.status(400).json({
                        error: `Reading at index ${i} has invalid localTime format. Expected format: HH:MM:SS.sssZ (e.g., 12:34:56.789Z)`,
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
            const { id } = req.params;
            const endpointId = parseInt(id);
            const limit = req.query.limit ? parseInt(req.query.limit) : 10;

            if (isNaN(endpointId)) {
                return res.status(400).json({ error: "Invalid endpoint ID" });
            }

            if (isNaN(limit) || limit < 1 || limit > 100) {
                return res
                    .status(400)
                    .json({ error: "Limit must be between 1 and 100" });
            }

            const scans = await scanService.getRecentScans(endpointId, limit);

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
