const prisma = require("../db");
const bcrypt = require("bcryptjs");
const { signAccessToken } = require("../utils/jwt");

/**
 * Service for handling authentication logic
 * Manages user authentication, token generation, and credential verification
 */
class AuthService {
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
     * Authenticate user with email and password
     * @param {string} email - User email
     * @param {string} password - Plain text password
     * @returns {Promise<Object>} Object containing accessToken and user info
     * @throws {Error} If authentication fails
     */
    async login(email, password) {
        const normalizedEmail = this._normalizeEmail(email);

        // Find user by email
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: {
                id: true,
                email: true,
                passwordHash: true,
            },
        });

        if (!user) {
            throw new Error("Invalid credentials");
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isPasswordValid) {
            throw new Error("Invalid credentials");
        }

        // Generate access token
        const accessToken = signAccessToken({ sub: user.id });

        // Return token and safe user data (no passwordHash)
        return {
            accessToken,
            user: {
                id: user.id,
                email: user.email,
            },
        };
    }

    /**
     * Verify if a user exists by email
     * @param {string} email - User email
     * @returns {Promise<boolean>} True if user exists
     */
    async userExists(email) {
        const normalizedEmail = this._normalizeEmail(email);
        const count = await prisma.user.count({
            where: { email: normalizedEmail },
        });
        return count > 0;
    }
}

module.exports = new AuthService();
