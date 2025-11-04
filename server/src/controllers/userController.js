const userService = require("../services/userService");
const { validateEmail, validatePassword } = require("../utils/validate");

/**
 * Controller for handling user-related HTTP requests
 * Validates input, calls service layer, and returns appropriate responses
 */
class UserController {
    /**
     * GET /api/users - Retrieve all users
     */
    async getAllUsers(req, res) {
        try {
            const users = await userService.getAllUsers();
            res.json(users);
        } catch (error) {
            console.error("Error fetching users:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }

    /**
     * GET /api/users/:id - Retrieve user by ID
     */
    async getUserById(req, res) {
        try {
            const userId = req.params.id;

            const user = await userService.getUserById(userId);

            if (!user) {
                return res.status(404).json({ error: "User not found" });
            }

            res.json(user);
        } catch (error) {
            console.error("Error fetching user:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }

    /**
     * POST /api/users - Create a new user
     */
    async createUser(req, res) {
        try {
            const { email, password } = req.body;

            // Validation
            if (!email || !password) {
                return res
                    .status(400)
                    .json({ error: "Email and password are required" });
            }

            if (!validateEmail(email)) {
                return res.status(400).json({ error: "Invalid email address" });
            }

            if (!validatePassword(password)) {
                return res.status(400).json({
                    error: "Password must be at least 8 characters long and contain both letters and numbers",
                });
            }

            const user = await userService.createUser(email, password);

            res.status(201).location(`/users/${user.id}`).json(user);
        } catch (error) {
            console.error("Error creating user:", error);

            // Handle unique constraint violation (duplicate email)
            if (
                error.code === "P2002" &&
                error.meta?.target?.includes("email")
            ) {
                return res.status(409).json({ error: "Email already exists" });
            }

            res.status(500).json({ error: "Failed to create user" });
        }
    }

    /**
     * PUT /api/users/:id - Update a user
     */
    async updateUser(req, res) {
        try {
            const userId = req.params.id;
            const { email, password } = req.body;

            // Check if user exists
            const exists = await userService.userExistsById(userId);
            if (!exists) {
                return res.status(404).json({ error: "User not found" });
            }

            // Build update data with validation
            const updateData = {};

            if (email !== undefined) {
                if (!validateEmail(email)) {
                    return res
                        .status(400)
                        .json({ error: "Invalid email address" });
                }
                updateData.email = email;
            }

            if (password !== undefined) {
                if (!validatePassword(password)) {
                    return res.status(400).json({
                        error: "Password must be at least 8 characters long and contain both letters and numbers",
                    });
                }
                updateData.password = password;
            }

            // Check if there's anything to update
            if (Object.keys(updateData).length === 0) {
                return res
                    .status(400)
                    .json({ error: "No valid fields to update" });
            }

            const updatedUser = await userService.updateUser(
                userId,
                updateData
            );

            res.json(updatedUser);
        } catch (error) {
            console.error("Error updating user:", error);

            // Handle unique constraint violation (duplicate email)
            if (
                error.code === "P2002" &&
                error.meta?.target?.includes("email")
            ) {
                return res.status(409).json({ error: "Email already exists" });
            }

            res.status(500).json({ error: "Failed to update user" });
        }
    }

    /**
     * DELETE /api/users/:id - Delete a user
     */
    async deleteUser(req, res) {
        try {
            const userId = req.params.id;

            await userService.deleteUser(userId);
            res.status(204).end();
        } catch (error) {
            console.error("Error deleting user:", error);

            // Handle user not found
            if (error.code === "P2025") {
                return res.status(404).json({ error: "User not found" });
            }

            res.status(500).json({ error: "Failed to delete user" });
        }
    }
}

module.exports = new UserController();
