const prisma = require("../db");

const apiKeyAuth = async (req, res, next) => {
    try {
        const apiKey = req.headers["x-api-key"];

        if (!apiKey) {
            return res.status(401).json({ error: "API key required" });
        }

        const endpoint = await prisma.endpoint.findUnique({
            where: { apiKey: apiKey },
        });

        if (!endpoint) {
            return res.status(403).json({ error: "Invalid API key" });
        }

        if (!endpoint.isActive) {
            return res.status(403).json({ error: "Endpoint is not active" });
        }

        req.endpoint = endpoint;
        next();
    } catch (error) {
        console.error("API key authentication error:", error);
        res.status(500).json({ error: "Authentication failed" });
    }
};

module.exports = { apiKeyAuth };
