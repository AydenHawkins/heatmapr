const express = require("express");
const cors = require("cors");
require("dotenv").config();

const scanRouter = require("./routes/scan");
const endpointRouter = require("./routes/endpoint");
const userRouter = require("./routes/user");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/scans", scanRouter);
app.use("/api/endpoints", endpointRouter);
app.use("/api/user", userRouter);

// Simple test route
app.get("/hello", (req, res) => {
  res.json({ message: "Hello back!" });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
