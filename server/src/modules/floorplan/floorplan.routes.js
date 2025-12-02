const express = require("express");
const router = express.Router();
const floorPlanController = require("./floorplan.controller");
const { upload } = require("../../middleware/upload");
const { tokenAuth } = require("../../middleware/tokenAuth");

// Public routes (read-only access for demo purposes)
// GET /api/floorplan/active - Get active floor plan
router.get("/active", floorPlanController.getActiveFloorPlan);

// GET /api/floorplan - Get all floor plans
router.get("/", floorPlanController.getAllFloorPlans);

// GET /api/floorplan/:id - Get floor plan by ID
router.get("/:id", floorPlanController.getFloorPlanById);

// Protected routes (require authentication)
// POST /api/floorplan - Upload floor plan image
router.post(
  "/",
  tokenAuth,
  upload.single("image"),
  floorPlanController.uploadFloorPlan,
);

// PUT /api/floorplan/:id/dimensions - Set room dimensions
router.put("/:id/dimensions", tokenAuth, floorPlanController.setDimensions);

// PUT /api/floorplan/:id/activate - Activate floor plan
router.put("/:id/activate", tokenAuth, floorPlanController.activateFloorPlan);

// DELETE /api/floorplan/:id - Delete floor plan
router.delete("/:id", tokenAuth, floorPlanController.deleteFloorPlan);

// PUT /api/floorplan/endpoint/:endpointId/position - Set endpoint position
router.put(
  "/endpoint/:endpointId/position",
  tokenAuth,
  floorPlanController.setEndpointPosition,
);

module.exports = router;
