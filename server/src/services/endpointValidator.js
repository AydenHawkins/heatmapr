const prisma = require("../db");

class EndpointValidator {
    constructor(heartbeatTimeoutMinutes = 5, scanTimeoutMinutes = 15) {
        this.heartbeatTimeoutMinutes = heartbeatTimeoutMinutes;
        this.scanTimeoutMinutes = scanTimeoutMinutes;
        this.intervalId = null;
    }

    start() {
        this.validateEndpoints();

        this.intervalId = setInterval(() => {
            this.validateEndpoints();
        }, 60 * 1000);

        console.log(
            `Endpoint validator started (heartbeat: ${this.heartbeatTimeoutMinutes}m, scan: ${this.scanTimeoutMinutes}m)`
        );
    }

    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            console.log("Endpoint validator stopped");
        }
    }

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
                location: true,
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
                console.log(
                    `  - ${endpoint.name} (ID: ${endpoint.id}) - Last scan: ${lastScanStr}`
                );
            });
        }
    }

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
