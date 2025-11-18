/**
 * Centralized error handling middleware for Express
 */

/**
 * Error handler middleware
 * @param {Error} err - The error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    // Log error details for debugging
    console.error("Error occurred:");
    console.error("Message:", err.message);
    console.error("Stack:", err.stack);
    console.error("Path:", req.path);
    console.error("Method:", req.method);

    // Determine status code
    const statusCode = err.statusCode || err.status || 500;

    // Prepare error response
    const errorResponse = {
        success: false,
        error: {
            message: err.message || "Internal server error",
            ...(process.env.NODE_ENV !== "production" && {
                stack: err.stack,
                path: req.path,
                method: req.method,
            }),
        },
    };

    // Send error response
    res.status(statusCode).json(errorResponse);
};

module.exports = errorHandler;
