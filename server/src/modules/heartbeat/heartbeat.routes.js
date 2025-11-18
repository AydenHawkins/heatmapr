const express = require("express");
const router = express.Router();
const heartbeatController = require("./heartbeat.controller");
const { apiKeyAuth } = require("../../middleware/apiKeyAuth");

// POST /api/heartbeat - Pi checks in to indicate it's alive
router.post("/", apiKeyAuth, heartbeatController.receiveHeartbeat);

module.exports = router;
