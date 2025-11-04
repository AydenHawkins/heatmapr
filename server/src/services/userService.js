const prisma = require("../db");
const bcrypt = require("bcryptjs");

/**
 * Service for managing user business logic
 * Handles all database operations and business rules for users
 */
class UserService {
    /**
     * Normalize email to lowercase and trim whitespace
     * @param {string} email - Raw email input
     * @returns {string} Normalized email
     * @private
     */
    _normalizeEmail(email) {
        return String(email).trim().toLowerCase();
    }

    /**
     * Get all users (without sensitive data)
     * @returns {Promise<Array>} List of users
     */
    async getAllUsers() {
        return await prisma.user.findMany({
            select: {
                id: true,
                email: true,
                createdAt: true,
            },
        });
    }

    /**
     * Get user by ID (without sensitive data)
     * @param {string} id - User ID
     * @returns {Promise<Object|null>} User or null if not found
     */
    async getUserById(id) {
        return await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                email: true,
                createdAt: true,
            },
        });
    }

    /**
     * Create a new user with hashed password
     * @param {string} email - User email (will be normalized)
     * @param {string} password - Plain text password
     * @returns {Promise<Object>} Created user (without password)
     */
    async createUser(email, password) {
        const normalizedEmail = this._normalizeEmail(email);
        const passwordHash = await bcrypt.hash(password, 12);

        const user = await prisma.user.create({
            data: {
                email: normalizedEmail,
                passwordHash,
            },
            select: {
                id: true,
                email: true,
                createdAt: true,
            },
        });

        return user;
    }

    /**
     * Update a user's email and/or password
     * @param {string} id - User ID
     * @param {Object} data - Fields to update
     * @param {string} [data.email] - New email (will be normalized)
     * @param {string} [data.password] - New plain text password (will be hashed)
     * @returns {Promise<Object>} Updated user (without password)
     */
    async updateUser(id, data) {
        const updateData = {};

        if (data.email !== undefined) {
            updateData.email = this._normalizeEmail(data.email);
        }

        if (data.password !== undefined) {
            updateData.passwordHash = await bcrypt.hash(data.password, 12);
        }

        return await prisma.user.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                email: true,
                createdAt: true,
            },
        });
    }

    /**
     * Delete a user
     * @param {string} id - User ID
     * @returns {Promise<Object>} Deleted user
     */
    async deleteUser(id) {
        return await prisma.user.delete({
            where: { id },
        });
    }

    /**
     * Check if user exists by email
     * @param {string} email - User email (will be normalized)
     * @returns {Promise<boolean>} True if user exists
     */
    async userExistsByEmail(email) {
        const normalizedEmail = this._normalizeEmail(email);
        const count = await prisma.user.count({
            where: { email: normalizedEmail },
        });
        return count > 0;
    }

    /**
     * Check if user exists by ID
     * @param {string} id - User ID
     * @returns {Promise<boolean>} True if user exists
     */
    async userExistsById(id) {
        const count = await prisma.user.count({
            where: { id },
        });
        return count > 0;
    }
}

module.exports = new UserService();
