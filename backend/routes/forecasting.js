const express = require("express");
const router = express.Router();

const MealRecord = require("../models/MealRecord");
const requireAuth = require("../middleware/requireAuth");
const { AI_SERVICE_URL } = require("../config");

router.use(requireAuth);

// Only Providers can access forecasting
router.use((req, res, next) => {
  if (req.institution.role !== "Provider") {
    return res.status(403).json({
      message: "Only Providers can access forecasting",
    });
  }

  next();
});

// Generate forecasts using the AI service
router.get("/", async (req, res) => {
  try {
    const records = await MealRecord.find({
      institutionId: req.institution._id,
    }).lean();

    if (records.length === 0) {
      return res.json({
        method: "historical_average",
        forecasts: [],
      });
    }

    const input = records.map((record) => ({
      mealType: record.mealType,
      unit: record.unit,
      headcount: record.headcount,
      preparedQuantity: record.preparedQuantity,
      consumedQuantity: record.consumedQuantity,
      remainingQuantity: record.remainingQuantity,
    }));

    let aiResponse;

    try {
      aiResponse = await fetch(`${AI_SERVICE_URL}/forecast`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(10000),
      });
    } catch (error) {
      console.error("AI service connection error:", error.message);

      return res.status(503).json({
        message: "AI forecasting service is unavailable",
      });
    }

    if (!aiResponse.ok) {
      console.error("AI service returned:", aiResponse.status);

      return res.status(502).json({
        message: "AI service could not generate forecasts",
      });
    }

    const result = await aiResponse.json();

    if (!Array.isArray(result.forecasts)) {
      return res.status(502).json({
        message: "AI service returned an invalid forecast",
      });
    }

    return res.json(result);
  } catch (error) {
    console.error("Forecasting error:", error);

    return res.status(500).json({
      message: "Failed to generate forecasts",
    });
  }
});
router.post("/predict", async (req, res) => {
  try {
    const { mealType, unit, headcount } = req.body;

    const validMeals = ["Breakfast", "Lunch", "Dinner", "Other"];
    const validUnits = ["kg", "meals", "litres"];

    if (
      !validMeals.includes(mealType) ||
      !validUnits.includes(unit) ||
      !Number.isInteger(headcount) ||
      headcount < 1
    ) {
      return res.status(400).json({
        message: "Invalid meal type, unit, or headcount"
      });
    }

    const records = await MealRecord.find({
      institutionId: req.institution._id,
      mealType,
      unit
    }).lean();

  const response = await fetch(`${AI_SERVICE_URL}/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        mealType,
        unit,
        headcount,
        records: records.map((record) => ({
          mealType: record.mealType,
          unit: record.unit,
          headcount: record.headcount,
          preparedQuantity: record.preparedQuantity,
          consumedQuantity: record.consumedQuantity,
          remainingQuantity: record.remainingQuantity
        }))
      }),
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      return res.status(502).json({
        message: "AI prediction service returned an error"
      });
    }

    const prediction = await response.json();
    return res.json(prediction);
  } catch (error) {
    console.error("Prediction error:", error.message);
    return res.status(503).json({
      message: "Prediction service unavailable"
    });
  }
});
router.get("/history", async (req, res) => {
  try {
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - 9);

    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 10);

    const records = await MealRecord.find({
      institutionId: req.institution._id,
      mealDate: {
        $gte: start,
        $lt: end
      }
    })
      .sort({ mealDate: 1 })
      .lean();

    const groups = {};

    for (const record of records) {
      const date = new Date(record.mealDate)
        .toISOString()
        .slice(0, 10);

      const key = `${date}-${record.mealType}-${record.unit}`;

      if (!groups[key]) {
        groups[key] = {
          date,
          mealType: record.mealType,
          unit: record.unit,
          headcount: 0,
          prepared: 0,
          consumed: 0,
          surplus: 0
        };
      }

      const group = groups[key];

      group.headcount += record.headcount;
      group.prepared += record.preparedQuantity;
      group.consumed += record.consumedQuantity;
      group.surplus += record.remainingQuantity;
    }

    return res.json({
      days: 10,
      history: Object.values(groups)
    });
  } catch (error) {
    console.error("Forecast history error:", error.message);

    return res.status(500).json({
      message: "Failed to load forecasting history"
    });
  }
});
module.exports = router;