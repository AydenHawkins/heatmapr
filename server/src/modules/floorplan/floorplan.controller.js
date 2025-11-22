const floorPlanService = require("./floorplan.service");
const endpointService = require("../endpoint/endpoint.service");

class FloorPlanController {
  /**
   * POST /api/floorplan - Upload floor plan image
   */
  async uploadFloorPlan(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const { name, widthMeters, heightMeters, isActive } = req.body;
      const userId = req.userId; // Set by tokenAuth middleware

      if (!name) {
        return res.status(400).json({ error: "Floor plan name is required" });
      }

      // Optional numeric dimensions
      let widthMetersValue = null;
      let heightMetersValue = null;

      if (widthMeters !== undefined && widthMeters !== "") {
        const parsed = parseFloat(widthMeters);
        if (Number.isNaN(parsed) || parsed <= 0) {
          return res.status(400).json({
            error: "widthMeters must be a positive number if provided",
          });
        }
        widthMetersValue = parsed;
      }

      if (heightMeters !== undefined && heightMeters !== "") {
        const parsed = parseFloat(heightMeters);
        if (Number.isNaN(parsed) || parsed <= 0) {
          return res.status(400).json({
            error: "heightMeters must be a positive number if provided",
          });
        }
        heightMetersValue = parsed;
      }

      const shouldSetActive = isActive === "true" || isActive === true;

      const floorPlan = await floorPlanService.createAndOptionallyActivateFP(
        userId,
        req.file.filename,
        name,
        widthMetersValue,
        heightMetersValue,
        shouldSetActive,
      );

      res.status(201).json(floorPlan);
    } catch (error) {
      console.error("Error uploading floor plan:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }


  /**
   * PUT /api/floorplan/:id/dimensions - Set room dimensions
   */
  async setDimensions(req, res) {
    try {
      const { id } = req.params;
      const { widthMeters, heightMeters } = req.body;

      const w = Number(widthMeters);
      const h = Number(heightMeters);

      if (!Number.isFinite(w) || !Number.isFinite(h)) {
        return res.status(400).json({
          error: "Width and height in meters must be numbers",
        });
      }

      if (w <= 0 || h <= 0) {
        return res.status(400).json({
          error: "Dimensions must be positive numbers",
        });
      }

      const floorPlan = await floorPlanService.setDimensions(
        Number(id), w, h
      );

      res.json(floorPlan);
    } catch (error) {
      console.error("Error setting dimensions:", error);

      if (error.message === "Floor plan not found") {
        return res.status(404).json({ error: error.message });
      }

      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * PUT /api/floorplan/:id/activate - Activate floor plan
   */
  async activateFloorPlan(req, res) {
    try {
      const { id } = req.params;

      const floorPlan = await floorPlanService.activateFloorPlan(parseInt(id));

      res.json(floorPlan);
    } catch (error) {
      console.error("Error activating floor plan:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/floorplan/active - Get active floor plan
   */
  async getActiveFloorPlan(req, res) {
    try {
      const floorPlan = await floorPlanService.getActiveFloorPlan();

      if (!floorPlan) {
        return res.status(404).json({ error: "No active floor plan" });
      }

      res.json(floorPlan);
    } catch (error) {
      console.error("Error fetching active floor plan:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/floorplan - Get all floor plans
   */
  async getAllFloorPlans(req, res) {
    try {
      const floorPlans = await floorPlanService.getAllFloorPlans();
      res.json(floorPlans);
    } catch (error) {
      console.error("Error fetching floor plans:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/floorplan/:id - Get floor plan by ID
   */
  async getFloorPlanById(req, res) {
    try {
      const { id } = req.params;
      const floorPlan = await floorPlanService.getFloorPlanById(parseInt(id));

      if (!floorPlan) {
        return res.status(404).json({ error: "Floor plan not found" });
      }

      res.json(floorPlan);
    } catch (error) {
      console.error("Error fetching floor plan:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * DELETE /api/floorplan/:id - Delete floor plan
   */
  async deleteFloorPlan(req, res) {
    try {
      const { id } = req.params;
      await floorPlanService.deleteFloorPlan(parseInt(id));
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting floor plan:", error);

      if (error.message === "Floor plan not found") {
        return res.status(404).json({ error: error.message });
      }

      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * PUT /api/floorplan/endpoint/:endpointId/position - Set endpoint position from measurements
   */
  async setEndpointPosition(req, res) {
    try {
      const { endpointId } = req.params;
      const { distanceFromLeft, distanceFromTop } = req.body;

      if (distanceFromLeft === undefined || distanceFromTop === undefined) {
        return res.status(400).json({
          error: "Both distanceFromLeft and distanceFromTop are required",
        });
      }

      if (distanceFromLeft < 0 || distanceFromTop < 0) {
        return res.status(400).json({
          error: "Distances must be non-negative",
        });
      }

      const endpoint = await endpointService.updatePositionFromMeasurements(
        parseInt(endpointId),
        parseFloat(distanceFromLeft),
        parseFloat(distanceFromTop),
      );

      // Get active floor plan to return pixel coordinates for frontend
      const floorPlan = await floorPlanService.getActiveFloorPlan();

      if (floorPlan && floorPlan.pixelsPerMeter > 0) {
        const pixels = await floorPlanService.metersToPixels(
          floorPlan.id,
          endpoint.x,
          endpoint.y,
        );
        return res.json({
          endpoint,
          displayCoordinates: pixels,
        });
      }

      res.json({ endpoint });
    } catch (error) {
      console.error("Error setting endpoint position:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
}

module.exports = new FloorPlanController();
