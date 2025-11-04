const prisma = require("../db");

/**
 * Service for handling endpoint heartbeat logic
 * Updates endpoint online status when heartbeat is received
 */
class HeartbeatService {
    /**
     * Process heartbeat from an endpoint
     * Updates lastSeen and sets isOnline to true
     * @param {number} endpointId - ID of the endpoint sending heartbeat
     * @returns {Promise<Object>} Updated endpoint
     */
    async processHeartbeat(endpointId) {
        return await prisma.endpoint.update({
            where: { id: endpointId },
            data: {
                lastSeen: new Date(),
                isOnline: true,
            },
        });
    }
}

module.exports = new HeartbeatService();
