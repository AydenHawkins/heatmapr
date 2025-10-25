const express = require("express");
const bcrypt = require("bcryptjs");
const prisma = require("../db");
const router = express.Router();
const { signAccessToken } = require("../utils/jwt");

// POST api/login - Authenticate user with credentials and respond with JWT
router.post("/", async (req, res) => {
  try {
    const { email: rawEmail, password } = req.body;
    if (!rawEmail || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }
    const email = String(rawEmail).trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, passwordHash: true },
    });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const accessToken = signAccessToken({ sub: user.id });
    res.json({
      message: "Login successful",
      accessToken,
      user: { id: user.id, email: user.email },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Failed to login" });
  }
});
module.exports = router;
