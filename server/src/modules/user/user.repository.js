const prisma = require("../../db");

/**
 * Repository for user data access
 * Handles all database operations for users
 */
class UserRepository {
    /**
     * Get all users with specific fields
     * @param {Object} select - Fields to select
     * @returns {Promise<Array>} List of users
     */
    async findAll(select) {
        return await prisma.user.findMany({
            select,
        });
    }

    /**
     * Get user by ID
     * @param {string} id - User ID
     * @param {Object} select - Fields to select
     * @returns {Promise<Object|null>} User or null if not found
     */
    async findById(id, select) {
        return await prisma.user.findUnique({
            where: { id },
            select,
        });
    }

    /**
     * Get user by email
     * @param {string} email - User email
     * @param {Object} select - Fields to select
     * @returns {Promise<Object|null>} User or null if not found
     */
    async findByEmail(email, select) {
        return await prisma.user.findUnique({
            where: { email },
            select,
        });
    }

    /**
     * Create a new user
     * @param {Object} data - User data
     * @param {Object} select - Fields to select
     * @returns {Promise<Object>} Created user
     */
    async create(data, select) {
        return await prisma.user.create({
            data,
            select,
        });
    }

    /**
     * Update a user
     * @param {string} id - User ID
     * @param {Object} data - Fields to update
     * @param {Object} select - Fields to select
     * @returns {Promise<Object>} Updated user
     */
    async update(id, data, select) {
        return await prisma.user.update({
            where: { id },
            data,
            select,
        });
    }

    /**
     * Delete a user
     * @param {string} id - User ID
     * @returns {Promise<Object>} Deleted user
     */
    async delete(id) {
        return await prisma.user.delete({
            where: { id },
        });
    }

    /**
     * Count users by criteria
     * @param {Object} where - Where clause
     * @returns {Promise<number>} Count
     */
    async count(where) {
        return await prisma.user.count({
            where,
        });
    }
}

module.exports = new UserRepository();
