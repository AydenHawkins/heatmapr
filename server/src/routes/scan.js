const express = require("express");
const router = express.Router();
const prisma = require("../db");
const { apiKeyAuth } = require("../middleware/apiKeyAuth");

router.use(apiKeyAuth);

router.post("/", async (req, res) => {
    try {
        const { timestamp, readings } = req.body;
        const endpointId = req.endpoint.id;

        if (!timestamp || !readings || !Array.isArray(readings)) {
            return res.status(400).json({
                error: "Missing required fields: timestamp and readings array",
            });
        }

        const scan = await prisma.scan.create({
            data: {
                timestamp: new Date(timestamp),
                endpoint: {
                    connect: { id: endpointId },
                },
                readings: {
                    create: readings.map((reading) => ({
                        mac: reading.mac,
                        rssi: parseInt(reading.rssi),
                        localTime: new Date(
                            `${timestamp}T${reading.localTime}`
                        ),
                    })),
                },
            },
            include: { readings: true },
        });

        await prisma.endpoint.update({
            where: { id: endpointId },
            data: {
                lastScan: new Date(timestamp),
                lastSeen: new Date(),
                isOnline: true,
            },
        });

        res.status(201).json(scan);
    } catch (error) {
        console.error("Error creating scan:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

module.exports = router;
