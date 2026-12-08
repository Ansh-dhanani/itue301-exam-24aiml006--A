const path = require("path");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

// Load .env from the backend folder itself, so `node server.js`
// works the same whether run from repo root or from backend/
dotenv.config({ path: path.join(__dirname, ".env") });

const connectDB = require("./config/db");
const requestLogger = require("./middleware/requestLogger");

const app = express();

// Global middlewares
app.use(cors());
app.use(express.json());
app.use(requestLogger); // logs every request: [METHOD] [PATH] [STATUS] [TIME ms]

// Basic health route (API endpoints are added in routes/ in the next steps)
app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "MediSlot API is running" });
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB first, then start the server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
