const { verifyAccessToken } = require("../utils/jwt");

const tokenAuth = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization || "";

        if (!authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ error: "No token provided" });
        }

        const token = authHeader.slice(7).trim();
        const payload = verifyAccessToken(token);
        console.log("JWT payload:", payload);

        req.userId = payload.sub;
        next();
    } catch (error) {
        console.error("Token verification failed:", error);
        return res.status(401).json({ error: "Invalid or expired token" });
    }
};

module.exports = { tokenAuth };
