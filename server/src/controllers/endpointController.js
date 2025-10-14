const prisma = require('../db');

exports.getEndpointStatus = async (req, res) => {
    try {
        // const endpoints = await prisma.endpoint.findMany();

        // Mock data for demonstration purposes
        const endpoints = [
            { id: 1, name: 'Endpoint 1', lastSeen: 'active', online: true },
            { id: 2, name: 'Endpoint 2', lastSeen: 'inactive', online: false },
        ];
        res.json(endpoints);
    } catch (error) {
        console.error('Error fetching endpoints:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};