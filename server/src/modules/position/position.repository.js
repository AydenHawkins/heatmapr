const prisma = require("../../db");

/**
 * Repository for position data access
 * Handles all database operations for device positions
 */
class PositionRepository {
    /**
     * Find many device positions
     * @param {Object} query - Query options (where, orderBy, take, etc.)
     * @returns {Promise<Array>} Array of positions
     */
    async findMany(query) {
        return await prisma.devicePosition.findMany(query);
    }

    /**
     * Find first device position matching criteria
     * @param {Object} query - Query options (where, orderBy, etc.)
     * @returns {Promise<Object|null>} Position or null
     */
    async findFirst(query) {
        return await prisma.devicePosition.findFirst(query);
    }

    /**
     * Delete many device positions
     * @param {Object} where - Where clause
     * @returns {Promise<Object>} Delete result with count
     */
    async deleteMany(where) {
        return await prisma.devicePosition.deleteMany({
            where,
        });
    }
}

module.exports = new PositionRepository();
