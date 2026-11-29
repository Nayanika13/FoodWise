const mongoose = require("mongoose");

const mealRecordSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
      index: true
    },
    mealDate: {
      type: Date,
      required: true
    },
    mealType: {
      type: String,
      enum: ["Breakfast", "Lunch", "Dinner", "Other"],
      required: true
    },
    headcount: {
      type: Number,
      required: true,
      min: 1
    },
    preparedQuantity: {
      type: Number,
      required: true,
      min: 0.01
    },
    consumedQuantity: {
      type: Number,
      required: true,
      min: 0
    },
    remainingQuantity: {
      type: Number,
      required: true,
      min: 0
    },
    unit: {
      type: String,
      enum: ["kg", "meals", "litres"],
      required: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("MealRecord", mealRecordSchema);