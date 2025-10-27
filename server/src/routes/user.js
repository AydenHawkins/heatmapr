const express = require("express");
const bcrypt = require("bcryptjs");
const prisma = require("../db");
const router = express.Router();
const { validateEmail, validatePassword } = require("../utils/validate");

// GET /api/user - Retrieve all users
router.get("/", async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: { id: true, email: true, createdAt: true },
        });
        res.json(users);
    } catch (error) {
        console.error("Error fetching users:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// GET /api/user/:id - Retrieve user by ID
router.get("/:id", async (req, res) => {
    try {
        const userId = req.params.id;

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true, createdAt: true },
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json(user);
    } catch (error) {
        console.error("Error fetching user:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// POST api/user - Create a new user
router.post("/", async (req, res) => {
    try {
        const { email: rawEmail, password } = req.body;

        if (!rawEmail || !password) {
            return res
                .status(400)
                .json({ error: "Email and password are required" });
        }

        const email = String(rawEmail).trim().toLowerCase();
        if (!validateEmail(email)) {
            return res.status(400).json({ error: "Invalid email address" });
        }
        if (!validatePassword(password)) {
            return res.status(400).json({
                error: "Password must be at least 8 characters long and contain both letters and numbers",
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await prisma.user.create({
            data: { email, passwordHash },
            select: { id: true, email: true, createdAt: true },
        });

        res.status(201).location(`/user/${user.id}`).json(user);
    } catch (error) {
        if (
            error.code === "P2002" &&
            error.meta &&
            error.meta.target.includes("email")
        ) {
            return res.status(409).json({ error: "Email already exists" });
        }
        res.status(500).json({ error: "Failed to create user" });
    }
});

module.exports = router;
