/**
 * Validate email address format
 * @param {string} email - Email address to validate
 * @returns {boolean} True if valid email format
 */
const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
};

/**
 * Validate password strength
 * Requirements:
 * - At least 8 characters
 * - At least one letter (a-z or A-Z)
 * - At least one number (0-9)
 * - Special characters are allowed but not required
 * @param {string} password - Password to validate
 * @returns {boolean} True if password meets requirements
 */
const validatePassword = (password) => {
    return /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password);
};

module.exports = {
    validateEmail,
    validatePassword,
};
