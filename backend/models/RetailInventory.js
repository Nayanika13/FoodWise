const mongoose = require("mongoose");

const retailInventorySchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
      index: true,
    },

    productName: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.01,
    },

    unit: {
      type: String,
      enum: ["kg", "meals", "packets", "litres"],
      required: true,
    },

    manufactureDate: {
      type: Date,
      required: true,
    },

    expiryDate: {
      type: Date,
      required: true,
    },

    originalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    discountedPrice: {
      type: Number,
      min: 0,
    },

    storageInfo: {
      type: String,
      required: true,
      trim: true,
    },

    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FoodListing",
      default: null,
    },
  },
  { timestamps: true }
);

retailInventorySchema.pre("validate", function () {
  if (
    this.manufactureDate &&
    this.expiryDate &&
    this.expiryDate < this.manufactureDate
  ) {
    this.invalidate(
      "expiryDate",
      "Expiry date cannot be before manufacture date"
    );
  }

  if (
    this.discountedPrice != null &&
    this.discountedPrice >= this.originalPrice
  ) {
    this.invalidate(
      "discountedPrice",
      "Discounted price must be lower than original price"
    );
  }
});

module.exports = mongoose.model(
  "RetailInventory",
  retailInventorySchema
);