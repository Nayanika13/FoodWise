const mongoose = require("mongoose");

const FoodListingSchema = new mongoose.Schema(
  {
    foodName: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0.01 },
    unit: {
      type: String,
      enum: ["kg", "meals", "packets", "litres"],
      required: true,
    },
    sourceType: {
      type: String,
      enum: ["mess", "caterer", "retailer"],
      required: true,
    },
    sourceName: { type: String, required: true, trim: true },
    institutionId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Institution",
  index: true,
},
inventoryId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "RetailInventory",
  unique: true,
  sparse: true,
},

reservedByInstitutionId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Institution",
  index: true,
},
    expiryAt: { type: Date, required: true },

// Food date information
cookedAt: { type: Date },
preparedAt: { type: Date },
manufacturedAt: { type: Date },

expiryType: {
  type: String,
  enum: ["use_by", "best_before"],
  default: "use_by",
},

// Food safety and pickup information
pickupDeadlineAt: {
  type: Date,
},

packagingCondition: {
  type: String,
  enum: ["intact", "damaged", "not_applicable"],
},

handlingNotes: {
  type: String,
  trim: true,
  maxlength: 500,
},

providerSafetyDeclaration: {
  type: Boolean,
  default: false,
},

safetyDeclaredAt: {
  type: Date,
},
foodType: {
  type: String,
  enum: ["veg", "non-veg", "vegan", "other"]
},

storageRequirement: {
  type: String,
  enum: ["ambient", "chilled", "frozen"],
  trim: true
},
photoUrl: { type: String },

photoUrls: {
  type: [String],
  default: [],
  validate: {
    validator: (photos) => photos.length <= 5,
    message: "A listing can have a maximum of 5 photos",
  },
},
pickupAddress: {
  type: String,
  trim: true,
},
pickupLatitude: {
  type: Number,
  min: -90,
  max: 90,
},
pickupLongitude: {
  type: Number,
  min: -180,
  max: 180,
},
contactPhone: {
  type: String,
  trim: true,
},
contactName: {
  type: String,
  trim: true,
},
retailOfferType: {
  type: String,
  enum: ["free", "discounted"],
},

originalPrice: {
  type: Number,
  min: 0,
},

discountedPrice: {
  type: Number,
  min: 0,
},
    status: {
  type: String,
  enum: ["available", "reserved", "collected", "expired"],
  default: "available",
},
reservedBy: { type: String, trim: true },
reservedAt: { type: Date },
// Provider-to-NGO collection workflow
providerReadyAt: {
  type: Date,
},

providerReadyBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Institution",
},

handoverAt: {
  type: Date,
},

handoverBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Institution",
},

receivedAt: {
  type: Date,
},

receivedBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Institution",
},

collectedQuantity: {
  type: Number,
  min: 0.01,
},

// Collection audit trail
collectionHistory: [
  {
    action: {
      type: String,
      enum: [
        "reserved",
        "provider_ready",
        "handed_over",
        "received",
        "cancelled",
        "expired",
      ],
      required: true,
    },

    actorInstitutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
    },

    actorRole: {
      type: String,
      enum: ["Provider", "Retailer", "NGO"],
      required: true,
    },

    at: {
      type: Date,
      default: Date.now,
    },

    quantity: {
      type: Number,
      min: 0,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
],
  },
  { timestamps: true }
);

module.exports = mongoose.model("FoodListing", FoodListingSchema);