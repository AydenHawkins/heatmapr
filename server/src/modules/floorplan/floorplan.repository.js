const prisma = require("../../db");

/**
 * Repository for floor plan data access
 * Handles all database operations for floor plans
 */
class FloorPlanRepository {
    /**
     * Create a new floor plan
     * @param {Object} data - Floor plan data
     * @returns {Promise<Object>} Created floor plan
     */
    async create(data) {
        return await prisma.floorPlan.create({
            data,
        });
    }

    /**
     * Find floor plan by ID
     * @param {number} id - Floor plan ID
     * @returns {Promise<Object|null>} Floor plan or null
     */
    async findById(id) {
        return await prisma.floorPlan.findUnique({
            where: { id },
        });
    }

    /**
     * Find first floor plan matching criteria
     * @param {Object} where - Where clause
     * @returns {Promise<Object|null>} Floor plan or null
     */
    async findFirst(where) {
        return await prisma.floorPlan.findFirst({
            where,
        });
    }

    /**
     * Find all floor plans
     * @param {Object} query - Query options (orderBy, etc.)
     * @returns {Promise<Array>} Array of floor plans
     */
    async findAll(query) {
        return await prisma.floorPlan.findMany(query);
    }

    /**
     * Update a floor plan
     * @param {number} id - Floor plan ID
     * @param {Object} data - Data to update
     * @returns {Promise<Object>} Updated floor plan
     */
    async update(id, data) {
        return await prisma.floorPlan.update({
            where: { id },
            data,
        });
    }

    /**
     * Update many floor plans
     * @param {Object} where - Where clause
     * @param {Object} data - Data to update
     * @returns {Promise<Object>} Update result
     */
    async updateMany(where, data) {
        return await prisma.floorPlan.updateMany({
            where,
            data,
        });
    }

    /**
     * Delete a floor plan
     * @param {number} id - Floor plan ID
     * @returns {Promise<Object>} Deleted floor plan
     */
    async delete(id) {
        return await prisma.floorPlan.delete({
            where: { id },
        });
    }
}

module.exports = new FloorPlanRepository();
