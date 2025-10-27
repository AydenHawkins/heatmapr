const prisma = require("../db");

class EndpointValidator {
    constructor(timeoutMinutes = 10) {
        this.timeoutMinutes = timeoutMinutes;
        this.intervalId = null;
    }

    start() {
        this.validateEndpoints();

        this.intervalId = setInterval(() => {
            this.validateEndpoints();
        }, 60 * 1000);

        console.log(
            `Endpoint validator started (timeout: ${this.timeoutMinutes} minutes)`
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
            const timeoutMs = this.timeoutMinutes * 60 * 1000;
            const cutoffTime = new Date(Date.now() - timeoutMs);

            const result = await prisma.endpoint.updateMany({
                where: {
                    isOnline: true,
                    lastSeen: {
                        lt: cutoffTime,
                    },
                },
                data: {
                    isOnline: false,
                },
            });

            if (result.count > 0) {
                console.log(`Marked ${result.count} endpoint(s) as offline`);

                const offlineEndpoints = await prisma.endpoint.findMany({
                    where: {
                        isOnline: false,
                        lastSeen: {
                            lt: cutoffTime,
                        },
                    },
                    select: {
                        id: true,
                        name: true,
                        location: true,
                        lastSeen: true,
                    },
                });

                offlineEndpoints.forEach((endpoint) => {
                    console.log(
                        `  - ${endpoint.name} (ID: ${endpoint.id}) last seen: ${endpoint.lastSeen}`
                    );
                });
            }
        } catch (error) {
            console.error("Error validating endpoints:", error);
        }
    }

    async getHealthStats() {
        try {
            const [total, online, active] = await Promise.all([
                prisma.endpoint.count(),
                prisma.endpoint.count({ where: { isOnline: true } }),
                prisma.endpoint.count({ where: { isActive: true } }),
            ]);

            return {
                total,
                online,
                offline: total - online,
                active,
                inactive: total - active,
            };
        } catch (error) {
            console.error("Error getting health stats:", error);
            return null;
        }
    }
}

module.exports = EndpointValidator;
