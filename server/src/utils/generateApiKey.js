const crypto = require("crypto");

/**
 * Generate a cryptographically secure API key
 * @returns {string} 64-character hexadecimal API key
 */
function generateApiKey() {
    return crypto.randomBytes(32).toString("hex");
}

module.exports = generateApiKey;
