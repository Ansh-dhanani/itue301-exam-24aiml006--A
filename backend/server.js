const path = require("path");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

// Load .env from the backend folder itself, so `node server.js`
// works the same whether run from repo root or from backend/
dotenv.config({ path: path.join(__dirname, ".env") });

const connectDB = require("./config/db");
const requestLogger = require("./middleware/requestLogger");
const authRoutes = require("./routes/authRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");

// Register the appointment-booked listener once, at server start (Task 5).
// Requiring this file attaches the "appointment-booked" handler.
require("./listeners/reminderListener");

const app = express();

// Global middlewares
app.use(cors());
app.use(express.json());
app.use(requestLogger); // logs every request: [METHOD] [PATH] [STATUS] [TIME ms]

// Basic health route
app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "MediSlot API is running" });
});

// REST endpoints (all under /api/v1)
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/doctors", doctorRoutes);
app.use("/api/v1/appointments", appointmentRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

// Global error handler - registered LAST.
// Maps database errors to meaningful JSON, never exposes a stack trace:
// ValidationError -> 400 with messages, duplicate key (11000) -> 409,
// invalid ObjectId (CastError) -> 400.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: messages,
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "value";
    return res.status(409).json({
      success: false,
      message: `Duplicate ${field}. It already exists.`,
      errors: [`${field} already registered`],
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid id." });
  }

  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? "Internal server error." : err.message,
  });
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB first, then start the server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
