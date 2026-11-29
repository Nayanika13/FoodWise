const express = require("express");
const RetailInventory = require("../models/RetailInventory");
const FoodListing = require("../models/FoodListing");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

// Protect every inventory route
router.use(requireAuth);

// Allow only retailer accounts
router.use((req, res, next) => {
  if (req.institution.role !== "Retailer") {
    return res.status(403).json({
      error: "Only retailers can access inventory",
    });
  }

  next();
});

// Fields that retailers are allowed to submit
const allowedFields = [
  "productName",
  "category",
  "quantity",
  "unit",
  "manufactureDate",
  "expiryDate",
  "originalPrice",
  "discountedPrice",
  "storageInfo",
];

function getInventoryFields(body) {
  const fields = {};

  for (const key of allowedFields) {
    if (body[key] !== undefined) {
      fields[key] = body[key];
    }
  }

  return fields;
}

function handleError(res, error) {
  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      error: error.message,
    });
  }

  console.error("Inventory error:", error.message);

  return res.status(500).json({
    error: "Inventory operation failed",
  });
}

// CREATE inventory item
router.post("/", async (req, res) => {
  try {
    const item = await RetailInventory.create({
      ...getInventoryFields(req.body),
      institutionId: req.institution._id,
    });

    return res.status(201).json(item);
  } catch (error) {
    return handleError(res, error);
  }
});

// READ retailer's inventory
router.get("/", async (req, res) => {
  try {
    const items = await RetailInventory.find({
      institutionId: req.institution._id,
    }).sort({ expiryDate: 1 });

    return res.json(items);
  } catch (error) {
    return handleError(res, error);
  }
});

// UPDATE inventory item
router.patch("/:id", async (req, res) => {
  try {
    const item = await RetailInventory.findOne({
      _id: req.params.id,
      institutionId: req.institution._id,
    });

    if (!item) {
      return res.status(404).json({
        error: "Inventory item not found",
      });
    }

    if (item.listingId) {
      return res.status(409).json({
        error: "Published inventory cannot be edited",
      });
    }

    item.set(getInventoryFields(req.body));

    // Runs schema validation, including dates and prices
    await item.save();

    return res.json(item);
  } catch (error) {
    return handleError(res, error);
  }
});

// DELETE inventory item
router.delete("/:id", async (req, res) => {
  try {
    const item = await RetailInventory.findOne({
      _id: req.params.id,
      institutionId: req.institution._id,
    });

    if (!item) {
      return res.status(404).json({
        error: "Inventory item not found",
      });
    }

    if (item.listingId) {
      return res.status(409).json({
        error: "Published inventory cannot be deleted",
      });
    }

    await item.deleteOne();

    return res.json({
      message: "Inventory item deleted",
    });
  } catch (error) {
    return handleError(res, error);
  }
});

// Publish retail inventory to the marketplace
router.post("/:id/publish", async (req, res) => {
  try {
    const item = await RetailInventory.findOne({
      _id: req.params.id,
      institutionId: req.institution._id,
    });

    if (!item) {
      return res.status(404).json({
        error: "Inventory item not found",
      });
    }

    if (item.listingId) {
      return res.status(409).json({
        error: "Inventory item already published",
      });
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (item.expiryDate < today) {
      return res.status(400).json({
        error: "Expired inventory cannot be published",
      });
    }

    const { offerType, foodType } = req.body;

    if (!["free", "discounted"].includes(offerType)) {
      return res.status(400).json({
        error: "Select a valid offer type",
      });
    }

    if (
      offerType === "discounted" &&
      (
        item.originalPrice <= 0 ||
        item.discountedPrice == null ||
        item.discountedPrice <= 0 ||
        item.discountedPrice >= item.originalPrice
      )
    ) {
      return res.status(400).json({
        error: "Enter valid discounted pricing",
      });
    }

    const listing = await FoodListing.create({
      foodName: item.productName,
      quantity: item.quantity,
      unit: item.unit,
      sourceType: "retailer",
      sourceName: req.institution.institutionName,
      institutionId: req.institution._id,
      inventoryId: item._id,
      expiryAt: item.expiryDate,
      cookedAt: item.manufactureDate,
      foodType: foodType || "other",
      pickupAddress: req.institution.address,
      contactName: req.institution.contactName,
      contactPhone: req.institution.contactPhone,
      retailOfferType: offerType,
      originalPrice:
        offerType === "discounted"
          ? item.originalPrice
          : undefined,
      discountedPrice:
        offerType === "discounted"
          ? item.discountedPrice
          : undefined,
    });

    item.listingId = listing._id;
    await item.save();

    return res.status(201).json({
      message: "Inventory published successfully",
      listing,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: "Inventory item already published",
      });
    }

    return handleError(res, error);
  }
});
module.exports = router;