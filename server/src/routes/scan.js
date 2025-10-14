const express = require('express');
const router = express.Router();
const prisma = require('../db');

router.post('/', async (req, res) => {
    try {
        const { timestamp, endpointId, readings } = req.body;

        const scan = await prisma.scan.create({
            data: {
                timestamp: new Date(timestamp),
                endpoint: {
                    connect: { id: parseInt(endpointId) }
                },
                readings: {
                    create: readings.map(reading => ({
                        mac: reading.mac,
                        rssi: parseInt(reading.rssi),
                        localTime: new Date(`${timestamp}T${reading.localTime}`)
                    }))
                }
            },
            include: { readings: true }
        });

        await prisma.endpoint.update({
            where: { id: parseInt(endpointId) },
            data: { lastSeen: new Date(timestamp), isOnline: true }
        });

        res.status(201).json(scan);
    } catch (error) {
        console.error('Error creating scan:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
