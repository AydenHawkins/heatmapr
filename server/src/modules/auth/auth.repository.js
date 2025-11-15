const prisma = require("../../db");

/**
 * Repository for authentication data access
 * Handles database operations for authentication
 */
class AuthRepository {
    /**
     * Find user by email
     * @param {string} email - User email
     * @param {Object} select - Fields to select
     * @returns {Promise<Object|null>} User or null if not found
     */
    async findUserByEmail(email, select) {
        return await prisma.user.findUnique({
            where: { email },
            select,
        });
    }

    /**
     * Count users by criteria
     * @param {Object} where - Where clause
     * @returns {Promise<number>} Count
     */
    async countUsers(where) {
        return await prisma.user.count({
            where,
        });
    }
}

module.exports = new AuthRepository();
