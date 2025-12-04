require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");
const prisma = require("./db");
const EndpointValidator = require("./workers/endpointValidator");
const PositionCalculator = require("./workers/positionCalculator");
const errorHandler = require("./middleware/errorHandler");

// Route imports
const scanRouter = require("./modules/scan/scan.routes");
const endpointRouter = require("./modules/endpoint/endpoint.routes");
const userRouter = require("./modules/user/user.routes");
const loginRouter = require("./modules/auth/auth.routes");
const heartbeatRouter = require("./modules/heartbeat/heartbeat.routes");
const positionRouter = require("./modules/position/position.routes");
const floorPlanRouter = require("./modules/floorplan/floorplan.routes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" })); // Increased limit for large scan data

// Serve uploaded floorplan images
app.use("/uploads", express.static(path.join(__dirname, "../public/uploads")));

// API Routes
app.use("/api/scans", scanRouter);
app.use("/api/endpoints", endpointRouter);
app.use("/api/users", userRouter);
app.use("/api/login", loginRouter);
app.use("/api/heartbeat", heartbeatRouter);
app.use("/api/positions", positionRouter);
app.use("/api/floorplan", floorPlanRouter);
app.use(
    "/uploads",
    express.static(path.join(__dirname, "..", "public", "uploads"))
);

// Health check endpoint
app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Centralized error handling middleware
app.use(errorHandler);

// Start endpoint validator service
const validator = new EndpointValidator(5, 5);
validator.start();

// Start position calculator service - NEW
// OPTIMIZED: Increased interval to 30 seconds to reduce database load
// Removed excessive logging and implemented batch querying
const positionCalculator = new PositionCalculator(30); // Calculate every 30 seconds (reduced from 10)
positionCalculator.start();

// Graceful shutdown handler
const gracefulShutdown = async (signal) => {
    console.log(`${signal} received, shutting down gracefully...`);

    // Stop workers
    validator.stop();
    positionCalculator.stop();

    // Close Prisma connection
    await prisma.$disconnect();
    console.log("Database connections closed");

    process.exit(0);
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Start server
const PORT = process.env.PORT || 5001;
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
});
