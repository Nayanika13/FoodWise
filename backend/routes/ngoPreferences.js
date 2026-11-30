const express = require("express");
const Institution = require("../models/Institution");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

router.use(requireAuth);

// Only NGOs can access matching preferences
router.use((req, res, next) => {
  if (req.institution.role !== "NGO") {
    return res.status(403).json({
      error: "Only NGOs can access matching preferences"
    });
  }

  next();
});

// Get the logged-in NGO's preferences
router.get("/", async (req, res) => {
  try {
    return res.json(req.institution.ngoPreferences || {});
  } catch (error) {
    return res.status(500).json({
      error: "Unable to retrieve preferences"
    });
  }
});

// Save the logged-in NGO's preferences
router.put("/", async (req, res) => {
  try {
    const allowedFields = [
      "acceptedFoodTypes",
      "requiredQuantity",
      "preferredUnit",
      "serviceArea",
      "storageCapabilities",
      "pricePreference"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        error: "Provide at least one preference"
      });
    }

    const institution = await Institution.findById(
      req.institution._id
    );

    if (!institution) {
      return res.status(404).json({
        error: "NGO account not found"
      });
    }

    for (const [field, value] of Object.entries(updates)) {
      institution.set(`ngoPreferences.${field}`, value);
    }

    await institution.save();

    return res.json({
      message: "Preferences saved successfully",
      preferences: institution.ngoPreferences
    });
  } catch (error) {
    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        error: error.message
      });
    }

    console.error("NGO preferences error:", error.message);

    return res.status(500).json({
      error: "Unable to save preferences"
    });
  }
});

module.exports = router;