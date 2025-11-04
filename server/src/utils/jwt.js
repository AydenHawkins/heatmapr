const jwt = require("jsonwebtoken");

/**
 * Sign a JWT access token
 * @param {Object} payload - Token payload (e.g., { sub: userId })
 * @returns {string} Signed JWT token
 * @requires JWT_ACCESS_SECRET environment variable
 * @requires JWT_ACCESS_EXPIRATION environment variable (optional, defaults to 15m)
 */
function signAccessToken(payload) {
    return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
        algorithm: "HS256",
        expiresIn: process.env.JWT_ACCESS_EXPIRATION || "15m",
    });
}

/**
 * Verify and decode a JWT access token
 * @param {string} token - JWT token to verify
 * @returns {Object} Decoded token payload
 * @throws {JsonWebTokenError} If token is invalid
 * @throws {TokenExpiredError} If token is expired
 * @requires JWT_ACCESS_SECRET environment variable
 */
function verifyAccessToken(token) {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
        algorithms: ["HS256"],
    });
}

module.exports = { signAccessToken, verifyAccessToken };
