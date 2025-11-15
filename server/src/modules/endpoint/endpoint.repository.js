const prisma = require("../../db");

/**
 * Repository for endpoint data access
 * Handles all database operations for endpoints
 */
class EndpointRepository {
    /**
     * Get all endpoints
     * @returns {Promise<Array>} All endpoints
     */
    async findAll() {
        return await prisma.endpoint.findMany();
    }

    /**
     * Get endpoint by ID
     * @param {number} id - Endpoint ID
     * @returns {Promise<Object|null>} Endpoint or null if not found
     */
    async findById(id) {
        return await prisma.endpoint.findUnique({
            where: { id },
        });
    }

    /**
     * Get endpoint status by ID
     * @param {number} id - Endpoint ID
     * @param {Object} selectFields - Fields to select
     * @returns {Promise<Object|null>} Endpoint status or null
     */
    async findStatusById(id, selectFields) {
        return await prisma.endpoint.findUnique({
            where: { id },
            select: selectFields,
        });
    }

    /**
     * Get status of all endpoints
     * @param {Object} selectFields - Fields to select
     * @returns {Promise<Array>} Array of endpoint statuses
     */
    async findAllStatus(selectFields) {
        return await prisma.endpoint.findMany({
            select: selectFields,
        });
    }

    /**
     * Create a new endpoint
     * @param {Object} data - Endpoint data
     * @returns {Promise<Object>} Created endpoint
     */
    async create(data) {
        return await prisma.endpoint.create({
            data,
        });
    }

    /**
     * Update an existing endpoint
     * @param {number} id - Endpoint ID
     * @param {Object} data - Fields to update
     * @returns {Promise<Object>} Updated endpoint
     */
    async update(id, data) {
        return await prisma.endpoint.update({
            where: { id },
            data,
        });
    }

    /**
     * Delete an endpoint
     * @param {number} id - Endpoint ID
     * @returns {Promise<Object>} Deleted endpoint
     */
    async delete(id) {
        return await prisma.endpoint.delete({
            where: { id },
        });
    }

    /**
     * Count endpoints by criteria
     * @param {Object} where - Where clause
     * @returns {Promise<number>} Count
     */
    async count(where) {
        return await prisma.endpoint.count({
            where,
        });
    }
}

module.exports = new EndpointRepository();
