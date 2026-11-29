const express = require("express");
const router = express.Router();

const MealRecord = require("../models/MealRecord");
const requireAuth = require("../middleware/requireAuth");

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

// Generate historical demand forecasts
router.get("/", async (req, res) => {
  try {
    const records = await MealRecord.find({
      institutionId: req.institution._id,
    }).sort({ mealDate: -1, createdAt: -1 });

    const groups = {};

    for (const record of records) {
      const key = `${record.mealType}-${record.unit}`;

      if (!groups[key]) {
        groups[key] = {
          mealType: record.mealType,
          unit: record.unit,
          headcount: record.headcount,
          records: 0,
          consumedTotal: 0,
          preparedTotal: 0,
          remainingTotal: 0,
        };
      }

      const group = groups[key];

      group.records += 1;
      group.consumedTotal += record.consumedQuantity;
      group.preparedTotal += record.preparedQuantity;
      group.remainingTotal += record.remainingQuantity;
    }

    const forecasts = Object.values(groups).map((group) => ({
      mealType: group.mealType,
      unit: group.unit,
      headcount: group.headcount,
      records: group.records,
      predictedDemand: Number(
        (group.consumedTotal / group.records).toFixed(2)
      ),
      suggestedPreparation: Number(
        (group.preparedTotal / group.records).toFixed(2)
      ),
      expectedSurplus: Number(
        (group.remainingTotal / group.records).toFixed(2)
      ),
    }));

    return res.json({
      method: "historical_average",
      forecasts,
    });
  } catch (error) {
    console.error("Forecasting error:", error);

    return res.status(500).json({
      message: "Failed to generate forecasts",
    });
  }
});

module.exports = router;