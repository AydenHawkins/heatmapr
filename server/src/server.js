const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { tokenAuth } = require("./middleware/tokenAuth");
const EndpointValidator = require("./services/endpointValidator");

const scanRouter = require("./routes/scan");
const endpointRouter = require("./routes/endpoint");
const userRouter = require("./routes/user");
const loginRouter = require("./routes/login");
const heartbeatRouter = require("./routes/heartbeat");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/scans", scanRouter);
app.use("/api/endpoints", endpointRouter);
app.use("/api/user", userRouter);
app.use("/api/login", loginRouter);
app.use("/api/heartbeat", heartbeatRouter);

const validator = new EndpointValidator(10);
validator.start();

process.on("SIGTERM", () => {
    console.log("SIGTERM received, shutting down gracefully...");
    validator.stop();
});

process.on("SIGINT", () => {
    console.log("SIGINT received, shutting down gracefully...");
    validator.stop();
});

// Simple test route with access token requirement
app.get("/hello", tokenAuth, (req, res) => {
    res.json({ message: `Hello back user ${req.userId}!` });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, "0.0.0.0", () =>
    console.log(`Server running on port ${PORT}`)
);
