const express = require("express");
const FoodListing = require("../models/FoodListing");
const requireAuth = require("../middleware/requireAuth");
const matchListings = require("../services/matchListings");

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    if (req.institution.role !== "NGO") {
      return res.status(403).json({
        error: "Only NGOs can access recommendations"
      });
    }

   const now = new Date();

const listings = await FoodListing.find({
  status: "reserved",
pickupDeadlineAt: { $gt: now },
$or: [
  { expiryType: "best_before" },
  {
    expiryType: { $ne: "best_before" },
    expiryAt: { $gt: now }
  }
],
providerReadyAt: { $exists: false },
  packagingCondition: { $in: ["intact", "not_applicable"] },
  $or: [
    { expiryType: "best_before" },
    {
      expiryType: { $ne: "best_before" },
      expiryAt: { $gt: now }
    }
  ]
}).lean();

    const matches = matchListings(
      listings,
      req.institution.ngoPreferences || {}
    );

    return res.json({
      count: matches.length,
      matches
    });
  } catch (error) {
    console.error("NGO matching error:", error.stack);

    return res.status(500).json({
      error: "Unable to generate recommendations"
    });
  }
});

module.exports = router;