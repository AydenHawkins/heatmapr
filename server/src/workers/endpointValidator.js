const prisma = require("../db");

/**
 * Service for monitoring endpoint health
 * Periodically checks endpoints and marks offline ones
 * Alerts when endpoints are online but not scanning
 */
class EndpointValidator {
    /**
     * Create endpoint validator
     * @param {number} heartbeatTimeoutMinutes - Minutes before marking offline
     * @param {number} scanTimeoutMinutes - Minutes before warning about stale scans
     */
    constructor(heartbeatTimeoutMinutes = 5, scanTimeoutMinutes = 5) {
        this.heartbeatTimeoutMinutes = heartbeatTimeoutMinutes;
        this.scanTimeoutMinutes = scanTimeoutMinutes;
        this.intervalId = null;
    }

    /**
     * Start the validator - runs every minute
     */
    start() {
        this.validateEndpoints();

        this.intervalId = setInterval(() => {
            this.validateEndpoints();
        }, 60 * 1000);

        console.log(
            `Endpoint validator started (heartbeat: ${this.heartbeatTimeoutMinutes}m, scan: ${this.scanTimeoutMinutes}m)`
        );
    }

    /**
     * Stop the validator
     */
    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            console.log("Endpoint validator stopped");
        }
    }

    /**
     * Main validation logic - marks offline endpoints
     */
    async validateEndpoints() {
        try {
            const heartbeatCutoff = new Date(
                Date.now() - this.heartbeatTimeoutMinutes * 60 * 1000
            );

            const result = await prisma.endpoint.updateMany({
                where: {
                    isOnline: true,
                    OR: [
                        { lastSeen: { lt: heartbeatCutoff } },
                        { lastSeen: null },
                    ],
                },
                data: {
                    isOnline: false,
                },
            });

            if (result.count > 0) {
                console.log(
                    `Marked ${result.count} endpoint(s) as offline (no heartbeat)`
                );
            }

            await this.checkStaleScanners();
        } catch (error) {
            console.error("Error validating endpoints:", error);
        }
    }

    /**
     * Check for endpoints that are online but not scanning
     * Logs warnings but doesn't change status
     */
    async checkStaleScanners() {
        const scanCutoff = new Date(
            Date.now() - this.scanTimeoutMinutes * 60 * 1000
        );

        const staleEndpoints = await prisma.endpoint.findMany({
            where: {
                isOnline: true,
                isActive: true,
                OR: [{ lastScan: { lt: scanCutoff } }, { lastScan: null }],
            },
            select: {
                id: true,
                name: true,
                x: true,
                y: true,
                lastSeen: true,
                lastScan: true,
            },
        });

        if (staleEndpoints.length > 0) {
            console.log(
                `Warning: ${staleEndpoints.length} endpoint(s) online but not scanning:`
            );
            staleEndpoints.forEach((endpoint) => {
                const lastScanStr = endpoint.lastScan
                    ? endpoint.lastScan.toISOString()
                    : "never";
                const coords =
                    endpoint.x !== null && endpoint.y !== null
                        ? `(${endpoint.x}, ${endpoint.y})`
                        : "(no coordinates)";
                console.log(
                    `  - ${endpoint.name} ${coords} (ID: ${endpoint.id}) - Last scan: ${lastScanStr}`
                );
            });
        }
    }

    /**
     * Get health statistics for all endpoints
     * @returns {Promise<Object|null>} Health stats or null on error
     */
    async getHealthStats() {
        try {
            const heartbeatCutoff = new Date(
                Date.now() - this.heartbeatTimeoutMinutes * 60 * 1000
            );
            const scanCutoff = new Date(
                Date.now() - this.scanTimeoutMinutes * 60 * 1000
            );

            const [
                total,
                online,
                active,
                healthyScanning,
                onlineNotScanning,
                recentlyActive,
            ] = await Promise.all([
                prisma.endpoint.count(),
                prisma.endpoint.count({ where: { isOnline: true } }),
                prisma.endpoint.count({ where: { isActive: true } }),
                prisma.endpoint.count({
                    where: {
                        isOnline: true,
                        lastScan: { gte: scanCutoff },
                    },
                }),
                prisma.endpoint.count({
                    where: {
                        isOnline: true,
                        OR: [
                            { lastScan: { lt: scanCutoff } },
                            { lastScan: null },
                        ],
                    },
                }),
                prisma.endpoint.count({
                    where: {
                        lastSeen: { gte: heartbeatCutoff },
                    },
                }),
            ]);

            return {
                total,
                online,
                offline: total - online,
                active,
                inactive: total - active,
                healthyScanning,
                onlineNotScanning,
                recentlyActive,
                heartbeatTimeoutMinutes: this.heartbeatTimeoutMinutes,
                scanTimeoutMinutes: this.scanTimeoutMinutes,
            };
        } catch (error) {
            console.error("Error getting health stats:", error);
            return null;
        }
    }
}

module.exports = EndpointValidator;
