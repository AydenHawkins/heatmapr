const express = require("express");
const router = express.Router();
const prisma = require("../db");

const generateApiKey = require("../utilities/generateApiKey");

// GET /api/endpoints - Retrieve all endpoints
router.get("/", async (req, res) => {
    try {
        const endpoints = await prisma.endpoint.findMany();
        res.json(endpoints);
    } catch (error) {
        console.error("Error fetching endpoints:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// GET /api/endpoints/status - Get status of all endpoints or a specific endpoint by ID
router.get("/status", async (req, res) => {
    try {
        const { id } = req.query;

        if (id) {
            const endpointId = parseInt(id);
            if (isNaN(endpointId)) {
                return res.status(400).json({ error: "Invalid endpoint id" });
            }

            const endpoint = await prisma.endpoint.findUnique({
                where: { id: endpointId },
                select: {
                    id: true,
                    name: true,
                    location: true,
                    isOnline: true,
                    isActive: true,
                    lastSeen: true,
                    lastScan: true,
                },
            });

            if (!endpoint) {
                return res.status(404).json({
                    error: `Endpoint with id ${endpointId} not found`,
                });
            }

            return res.json(endpoint);
        }

        const endpoints = await prisma.endpoint.findMany({
            select: {
                id: true,
                name: true,
                location: true,
                isOnline: true,
                isActive: true,
                lastSeen: true,
                lastScan: true,
            },
        });

        res.json(endpoints);
    } catch (error) {
        console.error("Error fetching endpoint status:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// GET /api/endpoints/:id - Retrieve a specific endpoint by ID
router.get("/:id", async (req, res) => {
    const { id } = req.params;
    try {
        const endpoint = await prisma.endpoint.findUnique({
            where: { id: parseInt(id) },
        });
        if (endpoint) {
            res.json(endpoint);
        } else {
            res.status(404).json({ error: "Endpoint not found" });
        }
    } catch (error) {
        console.error("Error fetching endpoint:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// POST /api/endpoints - Register a new endpoint (with API key generation)
router.post("/", async (req, res) => {
    const { name, location, lastSeen, isOnline } = req.body;
    try {
        const apiKey = generateApiKey();

        const newEndpoint = await prisma.endpoint.create({
            data: {
                name,
                location: location ? location : null,
                lastSeen: lastSeen ? lastSeen : null,
                isOnline: isOnline !== undefined ? isOnline : false,
                apiKey,
                isActive: true,
            },
        });
        res.status(201).json(newEndpoint);
    } catch (error) {
        console.error("Error creating endpoint:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// POST /api/endpoints/:id/regenerate-key - Regenerate API key for an endpoint
router.post("/:id/regenerate-key", async (req, res) => {
    const { id } = req.params;
    try {
        const endpointId = parseInt(id);
        if (isNaN(endpointId)) {
            return res.status(400).json({ error: "Invalid endpoint id" });
        }

        const existingEndpoint = await prisma.endpoint.findUnique({
            where: { id: endpointId },
        });

        if (!existingEndpoint) {
            return res.status(404).json({ error: "Endpoint not found" });
        }

        const newApiKey = generateApiKey();

        const updatedEndpoint = await prisma.endpoint.update({
            where: { id: endpointId },
            data: { apiKey: newApiKey },
        });

        res.json({
            id: updatedEndpoint.id,
            name: updatedEndpoint.name,
            apiKey: updatedEndpoint.apiKey,
            message: "API key regenerated successfully",
        });
    } catch (error) {
        console.error("Error regenerating API key:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// PUT /api/endpoints/:id - Update an existing endpoint
router.put("/:id", async (req, res) => {
    const { id } = req.params;
    const { name, location, lastSeen, isOnline } = req.body;
    try {
        const updatedEndpoint = await prisma.endpoint.update({
            where: { id: parseInt(id) },
            data: { name, location, lastSeen, isOnline },
        });
        res.json(updatedEndpoint);
    } catch (error) {
        console.error("Error updating endpoint:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// DELETE /api/endpoints/:id - Delete an endpoint
router.delete("/:id", async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.endpoint.delete({
            where: { id: parseInt(id) },
        });
        res.status(204).end();
    } catch (error) {
        console.error("Error deleting endpoint:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

module.exports = router;
