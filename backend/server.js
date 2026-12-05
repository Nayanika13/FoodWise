require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const { AI_SERVICE_URL } = require("./config");

const authRouter = require("./routes/authRoutes");
const foodListingsRouter = require("./routes/foodListings");
const mealRecordsRouter = require("./routes/mealRecords");
const retailInventoryRouter = require("./routes/retailInventory");
const ngoPreferencesRouter = require("./routes/ngoPreferences");
const ngoMatchesRouter = require("./routes/ngoMatches");
const adminRouter = require("./routes/adminRoutes");

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (
  process.env.CORS_ORIGIN ||
  "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Middleware must come before the routes
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
  })
);
app.use(express.json());

// Serve uploaded food photos
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API routes
app.use("/api/auth", authRouter);
app.use("/api/listings", foodListingsRouter);
app.use("/api/meal-records", mealRecordsRouter);
app.use("/api/retail-inventory", retailInventoryRouter);
app.use("/api/forecasting", require("./routes/forecasting"));
app.use("/api/ngo-preferences", ngoPreferencesRouter);
app.use("/api/ngo-matches", ngoMatchesRouter);
app.use("/api/admin", adminRouter);

// Backend health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    database:
      mongoose.connection.readyState === 1
        ? "connected"
        : "disconnected",
  });
});

// AI service health check
app.get("/api/ai/health", async (req, res) => {
  try {
  const response = await fetch(`${AI_SERVICE_URL}/health`);

    if (!response.ok) {
      return res.status(502).json({
        status: "error",
        aiService: "unavailable",
      });
    }

    const data = await response.json();
    return res.json(data);
  } catch (error) {
    return res.status(503).json({
      status: "error",
      aiService: "unavailable",
    });
  }
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected successfully");

    app.listen(PORT, () => {
      console.log(`FoodWise backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Backend startup failed:", error.message);
    process.exit(1);
  }
}

startServer();