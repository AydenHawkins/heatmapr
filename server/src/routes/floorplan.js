const express = require("express");
const router = express.Router();
const floorPlanController = require("../controllers/floorPlanController");
const { upload } = require("../middleware/upload");
const { tokenAuth } = require("../middleware/tokenAuth");

// All routes require authentication
router.use(tokenAuth);

// POST /api/floorplan - Upload floor plan image
router.post("/", upload.single("image"), floorPlanController.uploadFloorPlan);

// GET /api/floorplan/active - Get active floor plan
router.get("/active", floorPlanController.getActiveFloorPlan);

// GET /api/floorplan - Get all floor plans
router.get("/", floorPlanController.getAllFloorPlans);

// GET /api/floorplan/:id - Get floor plan by ID
router.get("/:id", floorPlanController.getFloorPlanById);

// PUT /api/floorplan/:id/dimensions - Set room dimensions
router.put("/:id/dimensions", floorPlanController.setDimensions);

// PUT /api/floorplan/:id/activate - Activate floor plan
router.put("/:id/activate", floorPlanController.activateFloorPlan);

// DELETE /api/floorplan/:id - Delete floor plan
router.delete("/:id", floorPlanController.deleteFloorPlan);

// PUT /api/floorplan/endpoint/:endpointId/position - Set endpoint position
router.put(
    "/endpoint/:endpointId/position",
    floorPlanController.setEndpointPosition
);

module.exports = router;
