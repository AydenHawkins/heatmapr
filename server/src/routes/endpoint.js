const express = require("express");
const router = express.Router();
const endpointController = require("../controllers/endpointController");
const { tokenAuth } = require("../middleware/tokenAuth");

// Public routes (read-only)
router.get("/", endpointController.getAllEndpoints);
router.get("/status", endpointController.getEndpointStatus);
router.get("/:id", endpointController.getEndpointById);

// Protected routes (require authentication)
router.post("/", tokenAuth, endpointController.createEndpoint);
router.post(
    "/:id/regenerate-key",
    tokenAuth,
    endpointController.regenerateApiKey
);
router.put("/:id", tokenAuth, endpointController.updateEndpoint);
router.delete("/:id", tokenAuth, endpointController.deleteEndpoint);

module.exports = router;
