const prisma = require("../../db");

/**
 * Repository for heartbeat data access
 * Handles database operations for endpoint heartbeats
 */
class HeartbeatRepository {
    /**
     * Update endpoint status
     * @param {number} endpointId - Endpoint ID
     * @param {Object} data - Data to update
     * @returns {Promise<Object>} Updated endpoint
     */
    async updateEndpointStatus(endpointId, data) {
        return await prisma.endpoint.update({
            where: { id: endpointId },
            data,
        });
    }
}

module.exports = new HeartbeatRepository();
