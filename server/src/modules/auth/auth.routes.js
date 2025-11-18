const express = require("express");
const router = express.Router();
const authController = require("./auth.controller");

// POST /api/login - Authenticate user with credentials and respond with JWT
router.post("/", authController.login);

module.exports = router;
