const express = require('express');
const router = express.Router();
const prisma = require('../db');

// GET /api/endpoints - Retrieve all endpoints
router.get('/', async (req, res) => {
    try {
        const endpoints = await prisma.endpoint.findMany();
        res.json(endpoints);
    } catch (error) {
        console.error('Error fetching endpoints:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/endpoints/:id - Retrieve a specific endpoint by ID
router.get('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const endpoint = await prisma.endpoint.findUnique({
            where: { id: parseInt(id) },
        });
        if (endpoint) {
            res.json(endpoint);
        } else {
            res.status(404).json({ error: 'Endpoint not found' });
        }
    } catch (error) {
        console.error('Error fetching endpoint:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/endpoints - Register a new endpoint
router.post('/', async (req, res) => {
    const { name, location, lastSeen, isOnline } = req.body;
    try {
        const newEndpoint = await prisma.endpoint.create({
            data: {
                name,
                location: location ? location : null,
                lastSeen: lastSeen ? lastSeen : null,
                isOnline
            },
        });
        res.status(201).json(newEndpoint);
    } catch (error) {
        console.error('Error creating endpoint:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/endpoints/:id - Update an existing endpoint
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { name, location, lastSeen, isOnline } = req.body;
    try {
        const updatedEndpoint = await prisma.endpoint.update({
            where: { id: parseInt(id) },
            data: { name, location, lastSeen, isOnline },
        });
        res.json(updatedEndpoint);
    } catch (error) {
        console.error('Error updating endpoint:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/endpoints/:id - Delete an endpoint
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.endpoint.delete({
            where: { id: parseInt(id) },
        });
        res.status(204).end();
    } catch (error) {
        console.error('Error deleting endpoint:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// TODO implement updating and retrieving status of endpoints
router.get('/status', async (req, res) => {
    // Placeholder for status retrieval logic
    res.status(501).json({ error: 'Not implemented' });
});

module.exports = router;
