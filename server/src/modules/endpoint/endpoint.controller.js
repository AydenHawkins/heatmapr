const endpointService = require("./endpoint.service");

/**
 * Controller for handling endpoint-related HTTP requests
 * Validates input, calls service layer, and returns appropriate responses
 */
class EndpointController {
  /**
   * GET /api/endpoints - Retrieve all endpoints
   */
  async getAllEndpoints(req, res) {
    try {
      const endpoints = await endpointService.getAllEndpoints();
      res.json(endpoints);
    } catch (error) {
      console.error("Error fetching endpoints:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/endpoints/status - Get status of all endpoints or specific endpoint
   */
  async getEndpointStatus(req, res) {
    try {
      // Check for malicious query parameter patterns (object notation, etc.)
      // Examples: id[gt]=0 becomes req.query['id[gt]'] or req.query.id = {gt: 0}
      const queryKeys = Object.keys(req.query);
      for (const key of queryKeys) {
        if (key.includes("[") || key.includes("]")) {
          return res.status(400).json({ error: "Invalid endpoint ID format" });
        }
      }

      const { id } = req.query;

      // Check for malformed query parameters (object notation, arrays, etc.)
      // Express query parser can create objects from query strings like id[gt]=0
      if (id !== undefined && typeof id !== "string") {
        return res.status(400).json({ error: "Invalid endpoint ID format" });
      }

      if (id !== undefined) {
        // Validate ID format before attempting to parse
        // Must be a non-empty string containing only digits, with reasonable length
        if (
          id.trim() === "" ||
          !/^\d+$/.test(id) ||
          id.length > 10 // Prevent extremely large numbers
        ) {
          return res.status(400).json({ error: "Invalid endpoint ID format" });
        }

        const endpointId = parseInt(id, 10);

        // Additional validation after parsing
        if (endpointId <= 0 || endpointId > Number.MAX_SAFE_INTEGER) {
          return res.status(400).json({ error: "Invalid endpoint ID format" });
        }

        const endpoint = await endpointService.getEndpointStatus(endpointId);

        if (!endpoint) {
          return res.status(404).json({
            error: `Endpoint with id ${endpointId} not found`,
          });
        }

        return res.json(endpoint);
      }

      const endpoints = await endpointService.getEndpointStatus();
      res.json(endpoints);
    } catch (error) {
      console.error("Error fetching endpoint status:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/endpoints/:id - Retrieve a specific endpoint by ID
   */
  async getEndpointById(req, res) {
    try {
      const { id } = req.params;
      const endpointId = parseInt(id);

      if (isNaN(endpointId)) {
        return res.status(400).json({ error: "Invalid endpoint ID" });
      }

      const endpoint = await endpointService.getEndpointById(endpointId);

      if (!endpoint) {
        return res.status(404).json({ error: "Endpoint not found" });
      }

      res.json(endpoint);
    } catch (error) {
      console.error("Error fetching endpoint:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * POST /api/endpoints - Register a new endpoint
   */
  async createEndpoint(req, res) {
    try {
      const { name, x, y, z, lastSeen, isOnline } = req.body;
      const userId = req.userId; // Set by tokenAuth middleware

      // Validation
      if (!name) {
        return res.status(400).json({ error: "Name is required" });
      }

      // Optional coordinate validation
      if (x !== undefined && (isNaN(x) || x < 0)) {
        return res.status(400).json({ error: "Invalid x coordinate" });
      }
      if (y !== undefined && (isNaN(y) || y < 0)) {
        return res.status(400).json({ error: "Invalid y coordinate" });
      }
      if (z !== undefined && isNaN(z)) {
        return res.status(400).json({ error: "Invalid z coordinate" });
      }

      const newEndpoint = await endpointService.createEndpoint({
        userId,
        name,
        x: x !== undefined ? parseFloat(x) : null,
        y: y !== undefined ? parseFloat(y) : null,
        z: z !== undefined ? parseFloat(z) : 0.0,
        lastSeen: lastSeen ? new Date(lastSeen) : null,
        isOnline: isOnline !== undefined ? isOnline : false,
      });

      res.status(201).json(newEndpoint);
    } catch (error) {
      console.error("Error creating endpoint:", error);

      // Handle unique constraint violations (duplicate name or apiKey)
      if (error.code === "P2002") {
        return res.status(409).json({
          error: `Endpoint with this ${error.meta.target[0]} already exists`,
        });
      }

      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * POST /api/endpoints/:id/regenerate-key - Regenerate API key for an endpoint
   */
  async regenerateApiKey(req, res) {
    try {
      const { id } = req.params;
      const endpointId = parseInt(id);

      if (isNaN(endpointId)) {
        return res.status(400).json({ error: "Invalid endpoint id" });
      }

      // Check if endpoint exists
      const exists = await endpointService.endpointExists(endpointId);
      if (!exists) {
        return res.status(404).json({ error: "Endpoint not found" });
      }

      const updatedEndpoint =
        await endpointService.regenerateApiKey(endpointId);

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
  }

  /**
   * PUT /api/endpoints/:id - Update an existing endpoint
   */
  async updateEndpoint(req, res) {
    try {
      const { id } = req.params;
      const endpointId = parseInt(id);

      if (isNaN(endpointId)) {
        return res.status(400).json({ error: "Invalid endpoint ID" });
      }

      console.log("Update endpoint request body:", req.body);

      // Whitelist: only allow specific fields to be updated
      const allowedFields = {};

      if (req.body.name !== undefined) allowedFields.name = req.body.name;

      // Handle coordinates - allow null or valid numbers
      if (req.body.x !== undefined) {
        allowedFields.x = req.body.x === null ? null : parseFloat(req.body.x);
      }
      if (req.body.y !== undefined) {
        allowedFields.y = req.body.y === null ? null : parseFloat(req.body.y);
      }
      if (req.body.z !== undefined) {
        allowedFields.z = req.body.z === null ? null : parseFloat(req.body.z);
      }
      if (req.body.displayPixelX !== undefined) {
        allowedFields.displayPixelX =
          req.body.displayPixelX === null
            ? null
            : parseFloat(req.body.displayPixelX);
      }
      if (req.body.displayPixelY !== undefined) {
        allowedFields.displayPixelY =
          req.body.displayPixelY === null
            ? null
            : parseFloat(req.body.displayPixelY);
      }
      if (req.body.isActive !== undefined)
        allowedFields.isActive = req.body.isActive;

      // Validate coordinates if provided (not null)
      if (
        allowedFields.x !== undefined &&
        allowedFields.x !== null &&
        (isNaN(allowedFields.x) || allowedFields.x < 0)
      ) {
        return res.status(400).json({ error: "Invalid x coordinate" });
      }
      if (
        allowedFields.y !== undefined &&
        allowedFields.y !== null &&
        (isNaN(allowedFields.y) || allowedFields.y < 0)
      ) {
        return res.status(400).json({ error: "Invalid y coordinate" });
      }
      if (
        allowedFields.z !== undefined &&
        allowedFields.z !== null &&
        isNaN(allowedFields.z)
      ) {
        return res.status(400).json({ error: "Invalid z coordinate" });
      }

      const updatedEndpoint = await endpointService.updateEndpoint(
        endpointId,
        allowedFields,
      );

      res.json(updatedEndpoint);
    } catch (error) {
      console.error("Error updating endpoint:", error);

      // Handle endpoint not found
      if (error.code === "P2025") {
        return res.status(404).json({ error: "Endpoint not found" });
      }

      // Handle unique constraint violations
      if (error.code === "P2002") {
        return res.status(409).json({
          error: `Endpoint with this ${error.meta.target[0]} already exists`,
        });
      }

      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * DELETE /api/endpoints/:id - Delete an endpoint
   */
  async deleteEndpoint(req, res) {
    try {
      const { id } = req.params;
      const endpointId = parseInt(id);

      if (isNaN(endpointId)) {
        return res.status(400).json({ error: "Invalid endpoint ID" });
      }

      await endpointService.deleteEndpoint(endpointId);
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting endpoint:", error);

      // Handle endpoint not found
      if (error.code === "P2025") {
        return res.status(404).json({ error: "Endpoint not found" });
      }

      res.status(500).json({ error: "Internal server error" });
    }
  }
}

module.exports = new EndpointController();
