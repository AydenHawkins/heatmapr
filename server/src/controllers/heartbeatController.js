const heartbeatService = require("../services/heartbeatService");

/**
 * Controller for handling heartbeat HTTP requests
 * Processes Pi check-ins to update online status
 */
class HeartbeatController {
    /**
     * POST /api/heartbeat - Pi checks in to indicate it's alive
     */
    async receiveHeartbeat(req, res) {
        try {
            // req.endpoint is set by apiKeyAuth middleware
            const endpointId = req.endpoint.id;

            await heartbeatService.processHeartbeat(endpointId);

            res.json({
                status: "ok",
                timestamp: new Date().toISOString(),
                message: "Heartbeat received",
            });
        } catch (error) {
            console.error("Error processing heartbeat:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    }
}

module.exports = new HeartbeatController();
