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
  enum: ["Provider", "Retailer", "NGO", "Admin"],
  required: true
},
    accountStatus: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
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
    },

    // NGO marketplace matching preferences
    ngoPreferences: {
      acceptedFoodTypes: {
        type: [{
          type: String,
          enum: ["veg", "non-veg", "vegan", "other"]
        }],
        default: []
      },

      requiredQuantity: {
        type: Number,
        min: 0.01
      },

      preferredUnit: {
        type: String,
        enum: ["kg", "meals", "packets", "litres"]
      },

      serviceArea: {
        type: String,
        trim: true
      },

      storageCapabilities: {
        type: [{
          type: String,
          enum: ["ambient", "chilled", "frozen"]
        }],
        default: ["ambient"]
      },

      pricePreference: {
        type: String,
        enum: ["free", "discounted", "both"],
        default: "both"
      }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "Institution",
  institutionSchema
);