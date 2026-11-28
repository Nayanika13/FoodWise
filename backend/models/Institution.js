const mongoose = require("mongoose");

const institutionSchema = new mongoose.Schema(
  {
    institutionName: {
      type: String,
      required: true,
      trim: true
    },
    role: {
      type: String,
      enum: ["Provider", "Retailer", "NGO"],
      required: true
    },
    institutionType: {
      type: String,
      required: true,
      trim: true
    },
    contactName: {
      type: String,
      required: true,
      trim: true
    },
    contactPhone: {
      type: String,
      required: true,
      trim: true
    },
    address: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "Institution",
  institutionSchema
);