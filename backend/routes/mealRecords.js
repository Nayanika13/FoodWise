const express = require("express");
const router = express.Router();

const MealRecord = require("../models/MealRecord");
const requireAuth = require("../middleware/requireAuth");

// Only Providers can access meal records
router.use(requireAuth);

router.use((req, res, next) => {
  if (req.institution.role !== "Provider") {
    return res.status(403).json({
      message: "Only Providers can access meal records",
    });
  }

  next();
});

// Create a meal record
router.post("/", async (req, res) => {
  try {
    const {
      mealDate,
      mealType,
      headcount,
      preparedQuantity,
      consumedQuantity,
      unit,
    } = req.body;

    const prepared = Number(preparedQuantity);
    const consumed = Number(consumedQuantity);
    const people = Number(headcount);

    if (
      !mealDate ||
      !["Breakfast", "Lunch", "Dinner", "Other"].includes(mealType) ||
      !["kg", "meals", "litres"].includes(unit) ||
      !Number.isInteger(people) ||
      people < 1 ||
      !Number.isFinite(prepared) ||
      prepared <= 0 ||
      !Number.isFinite(consumed) ||
      consumed < 0 ||
      consumed > prepared ||
      Number.isNaN(new Date(mealDate).getTime())
    ) {
      return res.status(400).json({
        message: "Invalid meal record data",
      });
    }

    const record = await MealRecord.create({
      institutionId: req.institution._id,
      mealDate,
      mealType,
      headcount: people,
      preparedQuantity: prepared,
      consumedQuantity: consumed,
      remainingQuantity: Number((prepared - consumed).toFixed(3)),
      unit,
    });

    return res.status(201).json(record);
  } catch (error) {
    console.error("Create meal record error:", error);
    return res.status(500).json({
      message: "Failed to create meal record",
    });
  }
});

// Get this Provider's meal records
router.get("/", async (req, res) => {
  try {
    const records = await MealRecord.find({
      institutionId: req.institution._id,
    }).sort({ mealDate: -1, createdAt: -1 });

    return res.json(records);
  } catch (error) {
    console.error("Fetch meal records error:", error);
    return res.status(500).json({
      message: "Failed to fetch meal records",
    });
  }
});

module.exports = router;