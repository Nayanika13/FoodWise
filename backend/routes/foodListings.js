const express = require("express");
const FoodListing = require("../models/FoodListing");
const Institution = require("../models/Institution");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../uploads"));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];

    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Only JPEG, PNG and WebP photos are allowed"));
    }

    cb(null, true);
  }
});

const router = express.Router();
const requireAuth = require("../middleware/requireAuth");

router.use(requireAuth);
// Create a food listing with up to 5 photos
router.post("/", (req, res) => {
  upload.array("photo", 5)(req, res, async (uploadError) => {
    if (uploadError) {
      return res.status(400).json({
        error: uploadError.message
      });
    }

    const files = req.files || [];

    try {
      const {
  foodName,
  quantity,
  unit,
  sourceType,
  sourceName,
  expiryAt,
  cookedAt,
  foodType,
  pickupAddress,
  contactName,
  contactPhone,
  retailOfferType,
  originalPrice,
  discountedPrice
} = req.body;

if (sourceType === "retailer") {
  if (!["free", "discounted"].includes(retailOfferType)) {
    throw new Error("Select a retail offer type.");
  }

  if (retailOfferType === "discounted") {
    const original = Number(originalPrice);
    const discounted = Number(discountedPrice);

    if (
      !Number.isFinite(original) ||
      !Number.isFinite(discounted) ||
      original <= 0 ||
      discounted <= 0 ||
      discounted >= original
    ) {
      throw new Error(
        "Discounted price must be greater than zero and lower than the original price."
      );
    }
  }
}

      const photoUrls = files.map(
        (file) => `/uploads/${file.filename}`
      );
     if (!["Provider", "Retailer"].includes(req.institution.role)) {
  throw new Error("Only providers and retailers can create listings.");
}

if (
  (req.institution.role === "Retailer" && sourceType !== "retailer") ||
  (req.institution.role === "Provider" && sourceType === "retailer")
) {
  throw new Error("Invalid source type for this institution.");
}
      const listing = await FoodListing.create({
  foodName,
  quantity,
  unit,
  sourceType,
  institutionId: req.institution._id,
  sourceName: req.institution.institutionName,
  expiryAt,
   cookedAt,
  foodType,
  storageRequirement: req.body.storageRequirement || undefined,
  pickupAddress: req.institution.address,
  contactName: req.institution.contactName,
  contactPhone: req.institution.contactPhone,
                retailOfferType:
          sourceType === "retailer"
            ? retailOfferType
            : undefined,

        originalPrice:
          sourceType === "retailer" &&
          retailOfferType === "discounted"
            ? originalPrice
            : undefined,

        discountedPrice:
          sourceType === "retailer" &&
          retailOfferType === "discounted"
            ? discountedPrice
            : undefined,
        photoUrl: photoUrls[0],
        photoUrls
      });

      return res.status(201).json(listing);
    } catch (error) {
      files.forEach((file) => {
        fs.unlink(file.path, () => {});
      });

      return res.status(400).json({
        error: error.message || "Unable to create listing"
      });
    }
  });
});
  
// Dashboard summary
router.get("/summary", async (req, res) => {
  try {
    const [available, reserved, collected] = await Promise.all([
      FoodListing.countDocuments({
        status: "available",
        expiryAt: { $gt: new Date() }
      }),
      FoodListing.countDocuments({ status: "reserved" }),
      FoodListing.countDocuments({ status: "collected" })
    ]);

    res.json({
      available,
      reserved,
      collected
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);
    res.status(500).json({
      message: "Unable to load dashboard summary"
    });
  }
});

// Retrieve available food listings
// Get listings belonging to the logged-in institution
router.get("/mine", async (req, res) => {
  try {
    if (
      !["Provider", "Retailer"].includes(
        req.institution.role
      )
    ) {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    const listings = await FoodListing.find({
      institutionId: req.institution._id
    }).sort({ createdAt: -1 });

    return res.status(200).json(listings);
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch institution listings",
      error: error.message
    });
  }
});
router.get("/", async (req, res) => {
  try {
    const listings = await FoodListing.find({
      status: "available",
      expiryAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    res.json(listings);
  } catch (error) {
    res.status(500).json({ error: "Unable to retrieve listings" });
  }
});
// Reserve an available listing for an NGO
router.patch("/:id/reserve", async (req, res) => {
  try {
    if (req.institution.role !== "NGO") {
      return res.status(403).json({
        error: "Only NGOs can reserve listings"
      });
    }

    const { id } = req.params;

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return res.status(400).json({
        error: "Invalid listing ID"
      });
    }
      const institution = await Institution.findById(
      req.institution._id
    ).select("ngoPreferences");

    const storageCapabilities =
      institution?.ngoPreferences?.storageCapabilities || [];

    if (storageCapabilities.length === 0) {
      return res.status(400).json({
        error: "Save your NGO storage preferences before reserving food."
      });
    }
    const listing = await FoodListing.findOneAndUpdate(
         {
        _id: id,
        status: "available",
        expiryAt: { $gt: new Date() },
        storageRequirement: { $in: storageCapabilities }
      },
      {
        $set: {
          status: "reserved",
          reservedBy: req.institution.institutionName,
          reservedByInstitutionId: req.institution._id,
          reservedAt: new Date()
        }
      },
      { new: true, runValidators: true }
    );

       if (!listing) {
      return res.status(409).json({
        error:
          "Listing unavailable, expired, already reserved, or incompatible with your NGO storage capabilities."
      });
    }
    return res.json(listing);
  } catch {
    return res.status(500).json({
      error: "Unable to reserve listing"
    });
  }
});

// Collect the NGO's own reservation
router.patch("/:id/collect", async (req, res) => {
  try {
    if (req.institution.role !== "NGO") {
      return res.status(403).json({
        error: "Only NGOs can collect listings"
      });
    }

    const { id } = req.params;

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return res.status(400).json({
        error: "Invalid listing ID"
      });
    }

    const listing = await FoodListing.findOneAndUpdate(
      {
        _id: id,
        status: "reserved",
        reservedByInstitutionId: req.institution._id
      },
      { $set: { status: "collected" } },
      { new: true, runValidators: true }
    );

    if (!listing) {
      return res.status(409).json({
        error: "Reservation not found or already collected"
      });
    }

    return res.json({
      message: "Food collected successfully",
      listing
    });
  } catch {
    return res.status(500).json({
      error: "Failed to collect listing"
    });
  }
});

// Get this NGO's reservations
router.get("/reserved", async (req, res) => {
  try {
    if (req.institution.role !== "NGO") {
      return res.status(403).json({
        error: "Only NGOs can access reservations"
      });
    }

    const listings = await FoodListing.find({
      status: "reserved",
      reservedByInstitutionId: req.institution._id
    }).sort({ reservedAt: -1 });

    return res.json(listings);
  } catch {
    return res.status(500).json({
      error: "Failed to fetch reserved listings"
    });
  }
});


// Get this NGO's collected food
router.get("/collected", async (req, res) => {
  try {
    if (req.institution.role !== "NGO") {
      return res.status(403).json({
        message: "Only NGOs can access collection history"
      });
    }

    const listings = await FoodListing.find({
      status: "collected",
      reservedByInstitutionId: req.institution._id
    }).sort({ updatedAt: -1 });

    return res.json(listings);
  } catch (error) {
    console.error("Collection history error:", error);

    return res.status(500).json({
      message: "Failed to fetch collection history"
    });
  }
});


module.exports = router;
