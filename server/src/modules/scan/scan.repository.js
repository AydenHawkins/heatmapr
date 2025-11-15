const prisma = require("../../db");

/**
 * Repository for scan data access
 * Handles all database operations for scans and readings
 */
class ScanRepository {
    /**
     * Create scan with readings in a transaction
     * @param {Object} scanData - Scan data with readings
     * @returns {Promise<Object>} Created scan with readings
     */
    async createScan(scanData) {
        return await prisma.scan.create({
            data: scanData,
            include: {
                readings: true,
            },
        });
    }

    /**
     * Update endpoint status
     * @param {number} endpointId - Endpoint ID
     * @param {Object} data - Data to update
     * @returns {Promise<Object>} Updated endpoint
     */
    async updateEndpoint(endpointId, data) {
        return await prisma.endpoint.update({
            where: { id: endpointId },
            data,
        });
    }

    /**
     * Get recent scans for an endpoint
     * @param {number} endpointId - Endpoint ID
     * @param {number} limit - Number of recent scans to retrieve
     * @returns {Promise<Array>} Array of scans
     */
    async findRecentScans(endpointId, limit) {
        return await prisma.scan.findMany({
            where: { endpointId },
            orderBy: { createdAt: "desc" },
            take: limit,
            include: {
                readings: true,
            },
        });
    }

    /**
     * Get scan by ID
     * @param {number} scanId - Scan ID
     * @returns {Promise<Object|null>} Scan with readings or null
     */
    async findScanById(scanId) {
        return await prisma.scan.findUnique({
            where: { id: scanId },
            include: {
                readings: true,
                endpoint: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });
    }

    /**
     * Get all scans within a time range
     * @param {Date} startTime - Start of time range
     * @param {Date} endTime - End of time range
     * @returns {Promise<Array>} Array of scans
     */
    async findScansByTimeRange(startTime, endTime) {
        return await prisma.scan.findMany({
            where: {
                createdAt: {
                    gte: startTime,
                    lte: endTime,
                },
            },
            include: {
                readings: true,
                endpoint: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });
    }
}

module.exports = new ScanRepository();
