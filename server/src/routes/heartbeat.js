const express = require("express");
const router = express.Router();
const prisma = require("../db");
const { apiKeyAuth } = require("../middleware/apiKeyAuth");

router.use(apiKeyAuth);

// POST /api/heartbeat - Pi checks in to indicate it's alive
router.post("/", async (req, res) => {
    try {
        const endpointId = req.endpoint.id;

        await prisma.endpoint.update({
            where: { id: endpointId },
            data: {
                lastSeen: new Date(),
                isOnline: true,
            },
        });

        res.json({
            status: "ok",
            timestamp: new Date().toISOString(),
            message: "Heartbeat received",
        });
    } catch (error) {
        console.error("Error processing heartbeat:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

module.exports = router;
