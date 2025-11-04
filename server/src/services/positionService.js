const prisma = require("../db");

/**
 * Service for querying device positions
 * Handles fetching position data for frontend display
 */
class PositionService {
    /**
     * Get the latest position for each device
     * @param {number} withinSeconds - Only get positions calculated within this time window
     * @param {number} minConfidence - Minimum confidence threshold (0-1)
     * @returns {Promise<Array>} Array of latest positions
     */
    async getLatestPositions(withinSeconds = 60, minConfidence = 0.3) {
        const cutoffTime = new Date(Date.now() - withinSeconds * 1000);

        // Get all unique MAC addresses with recent positions
        const devices = await prisma.devicePosition.findMany({
            where: {
                timestamp: { gte: cutoffTime },
            },
            distinct: ["mac"],
            select: {
                mac: true,
            },
        });

        // For each device, get its most recent position
        const positions = [];

        for (const device of devices) {
            const position = await prisma.devicePosition.findFirst({
                where: {
                    mac: device.mac,
                    timestamp: { gte: cutoffTime },
                },
                orderBy: {
                    timestamp: "desc",
                },
            });

            if (position) {
                // Calculate confidence based on endpoint count
                const confidence = Math.min(
                    1.0,
                    position.endpointIds.length / 4
                );

                if (confidence >= minConfidence) {
                    positions.push({
                        ...position,
                        confidence,
                    });
                }
            }
        }

        return positions;
    }

    /**
     * Get position history for a specific device
     * @param {string} mac - Device MAC address
     * @param {number} limit - Maximum number of positions to return
     * @returns {Promise<Array>} Array of positions ordered by timestamp (newest first)
     */
    async getPositionHistory(mac, limit = 100) {
        const positions = await prisma.devicePosition.findMany({
            where: {
                mac: mac.toLowerCase(),
            },
            orderBy: {
                timestamp: "desc",
            },
            take: limit,
        });

        // Add confidence scores
        return positions.map((p) => ({
            ...p,
            confidence: Math.min(1.0, p.endpointIds.length / 4),
        }));
    }

    /**
     * Get positions within a time range
     * @param {Date} startTime - Start of time range
     * @param {Date} endTime - End of time range
     * @param {string} mac - Optional: filter by specific device
     * @returns {Promise<Array>} Array of positions
     */
    async getPositionsByTimeRange(startTime, endTime, mac = null) {
        const where = {
            timestamp: {
                gte: startTime,
                lte: endTime,
            },
        };

        if (mac) {
            where.mac = mac.toLowerCase();
        }

        const positions = await prisma.devicePosition.findMany({
            where,
            orderBy: {
                timestamp: "desc",
            },
        });

        // Add confidence scores
        return positions.map((p) => ({
            ...p,
            confidence: Math.min(1.0, p.endpointIds.length / 4),
        }));
    }

    /**
     * Get aggregated device count by area (for heatmap)
     * Divides the space into a grid and counts devices in each cell
     * @param {number} gridSize - Size of each grid cell in meters
     * @param {number} withinSeconds - Only count positions within this time window
     * @returns {Promise<Array>} Array of {x, y, count} objects
     */
    async getDeviceDensityGrid(gridSize = 1.0, withinSeconds = 60) {
        // Get latest positions (this already filters by time)
        const positions = await this.getLatestPositions(withinSeconds);

        // Create grid
        const grid = new Map();

        for (const position of positions) {
            // Snap to grid
            const gridX = Math.floor(position.x / gridSize) * gridSize;
            const gridY = Math.floor(position.y / gridSize) * gridSize;
            const key = `${gridX},${gridY}`;

            if (!grid.has(key)) {
                grid.set(key, { x: gridX, y: gridY, count: 0 });
            }

            grid.get(key).count++;
        }

        return Array.from(grid.values());
    }

    /**
     * Delete old positions (cleanup)
     * @param {number} olderThanHours - Delete positions older than this many hours
     * @returns {Promise<number>} Number of positions deleted
     */
    async deleteOldPositions(olderThanHours = 24) {
        const cutoffTime = new Date(
            Date.now() - olderThanHours * 60 * 60 * 1000
        );

        const result = await prisma.devicePosition.deleteMany({
            where: {
                timestamp: { lt: cutoffTime },
            },
        });

        return result.count;
    }
}

module.exports = new PositionService();
