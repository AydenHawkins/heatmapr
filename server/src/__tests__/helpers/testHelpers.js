const request = require("supertest");
const express = require("express");
const cors = require("cors");
const path = require("path");

// Route imports
const scanRouter = require("../../modules/scan/scan.routes");
const endpointRouter = require("../../modules/endpoint/endpoint.routes");
const userRouter = require("../../modules/user/user.routes");
const loginRouter = require("../../modules/auth/auth.routes");
const heartbeatRouter = require("../../modules/heartbeat/heartbeat.routes");
const positionRouter = require("../../modules/position/position.routes");
const floorPlanRouter = require("../../modules/floorplan/floorplan.routes");
const errorHandler = require("../../middleware/errorHandler");

/**
 * Creates a test Express app instance without starting workers
 * This is the same configuration as the main server but without background workers
 */
function createTestApp() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Serve uploaded floorplan images
  app.use(
    "/uploads",
    express.static(path.join(__dirname, "../../../public/uploads")),
  );

  // API Routes
  app.use("/api/scans", scanRouter);
  app.use("/api/endpoints", endpointRouter);
  app.use("/api/users", userRouter);
  app.use("/api/login", loginRouter);
  app.use("/api/heartbeat", heartbeatRouter);
  app.use("/api/positions", positionRouter);
  app.use("/api/floorplan", floorPlanRouter);

  // Health check endpoint
  app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Centralized error handling middleware
  app.use(errorHandler);

  return app;
}

/**
 * Makes a supertest request to the API
 */
function makeRequest() {
  return request(createTestApp());
}

module.exports = {
  createTestApp,
  makeRequest,
};
