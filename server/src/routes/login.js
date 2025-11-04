const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

// POST /api/login - Authenticate user with credentials and respond with JWT
router.post("/", authController.login);

module.exports = router;
