const authService = require("../services/authService");

/**
 * Controller for handling authentication-related HTTP requests
 * Validates input, calls auth service, and returns appropriate responses
 */
class AuthController {
    /**
     * POST /api/login - Authenticate user with credentials and respond with JWT
     */
    async login(req, res) {
        try {
            const { email, password } = req.body;

            // Validation
            if (!email || !password) {
                return res
                    .status(400)
                    .json({ error: "Email and password are required" });
            }

            // Authenticate user
            const result = await authService.login(email, password);

            res.json({
                message: "Login successful",
                accessToken: result.accessToken,
                user: result.user,
            });
        } catch (error) {
            console.error("Login error:", error);

            // Generic error message for security (don't reveal if user exists)
            if (error.message === "Invalid credentials") {
                return res
                    .status(401)
                    .json({ error: "Invalid email or password" });
            }

            res.status(500).json({ error: "Failed to login" });
        }
    }
}

module.exports = new AuthController();
