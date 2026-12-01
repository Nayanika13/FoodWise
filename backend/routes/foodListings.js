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
        expiryAt,
        cookedAt,
        preparedAt,
        manufacturedAt,
        expiryType,
        pickupDeadlineAt,
        foodType,
        storageRequirement,
        packagingCondition,
        handlingNotes,
        providerSafetyDeclaration,
        retailOfferType,
        originalPrice,
        discountedPrice
      } = req.body;

      // Verify institution permissions
      if (!["Provider", "Retailer"].includes(req.institution.role)) {
        throw new Error("Only providers and retailers can create listings.");
      }

      if (
        (req.institution.role === "Retailer" && sourceType !== "retailer") ||
        (req.institution.role === "Provider" && !["mess", "caterer"].includes(sourceType))
      ) {
        throw new Error("Invalid source type for this institution.");
      }

      // Validate food dates
      const expiryDate = new Date(expiryAt);
      const pickupDeadline = new Date(pickupDeadlineAt);
      const now = new Date();

      if (!expiryAt || Number.isNaN(expiryDate.getTime())) {
        throw new Error("Enter a valid expiry date.");
      }

      if (
        !pickupDeadlineAt ||
        Number.isNaN(pickupDeadline.getTime()) ||
        pickupDeadline <= now
      ) {
        throw new Error("Pickup deadline must be a valid future date and time.");
      }

      const expiryCutoff = new Date(expiryDate);

      // Treat date-only expiry values as valid through the end of that day
      if (/^\d{4}-\d{2}-\d{2}$/.test(expiryAt)) {
        expiryCutoff.setUTCHours(23, 59, 59, 999);
      }

      const selectedExpiryType = expiryType || "use_by";

      if (!["use_by", "best_before"].includes(selectedExpiryType)) {
        throw new Error("Select a valid expiry type.");
      }

      if (
        selectedExpiryType === "use_by" &&
        (expiryCutoff <= now || pickupDeadline > expiryCutoff)
      ) {
        throw new Error(
          "For use-by food, the expiry date must be in the future and the pickup deadline cannot be later than expiry."
        );
      }

      // Validate food safety information
      if (!["intact", "not_applicable"].includes(packagingCondition)) {
        throw new Error("Packaging must be intact or marked not applicable.");
      }

      if (
        providerSafetyDeclaration !== true &&
        providerSafetyDeclaration !== "true"
      ) {
        throw new Error("Confirm the food safety declaration before publishing.");
      }

      const selectedStorage = storageRequirement || "ambient";

      if (!["ambient", "chilled", "frozen"].includes(selectedStorage)) {
        throw new Error("Select a valid storage requirement.");
      }

      // Validate optional preparation/manufacture dates
      for (const [label, value] of [
        ["Preparation date", preparedAt],
        ["Manufacture date", manufacturedAt],
        ["Cooking date", cookedAt]
      ]) {
        if (value && Number.isNaN(new Date(value).getTime())) {
          throw new Error(`Enter a valid ${label.toLowerCase()}.`);
        }
      }

      if (preparedAt && new Date(preparedAt) > now) {
        throw new Error("Preparation date cannot be in the future.");
      }

      if (manufacturedAt && new Date(manufacturedAt) > now) {
        throw new Error("Manufacture date cannot be in the future.");
      }

      if (cookedAt && new Date(cookedAt) > now) {
        throw new Error("Cooking date cannot be in the future.");
      }

      // Validate retailer offers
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

      const listing = await FoodListing.create({
        foodName,
        quantity,
        unit,
        sourceType,
        institutionId: req.institution._id,
        sourceName: req.institution.institutionName,

        expiryAt,
        expiryType: selectedExpiryType,
        pickupDeadlineAt,

        cookedAt: cookedAt || undefined,
        preparedAt: preparedAt || undefined,
        manufacturedAt: manufacturedAt || undefined,

        foodType,
        storageRequirement: selectedStorage,
        packagingCondition,
        handlingNotes: handlingNotes || undefined,

        providerSafetyDeclaration: true,
        safetyDeclaredAt: now,

        pickupAddress: req.institution.address,
        contactName: req.institution.contactName,
        contactPhone: req.institution.contactPhone,

        retailOfferType:
          sourceType === "retailer" ? retailOfferType : undefined,

        originalPrice:
          sourceType === "retailer" && retailOfferType === "discounted"
            ? originalPrice
            : undefined,

        discountedPrice:
          sourceType === "retailer" && retailOfferType === "discounted"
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

  
// Dashboard summar
router.get("/summary", async (req, res) => {
  try {
    const now = new Date();

    const eligibilityFilter = {
      pickupDeadlineAt: { $gt: now },
      providerSafetyDeclaration: true,
      packagingCondition: {
        $in: ["intact", "not_applicable"]
      },
      $or: [
        { expiryType: "best_before" },
        {
          expiryType: { $ne: "best_before" },
          expiryAt: { $gt: now }
        }
      ]
    };

    const [available, reserved, collected] = await Promise.all([
      FoodListing.countDocuments({
        status: "available",
        ...eligibilityFilter
      }),
      FoodListing.countDocuments({
        status: "reserved"
      }),
      FoodListing.countDocuments({
        status: "collected",
        receivedAt: { $exists: true },
        collectedQuantity: { $gt: 0 }
      })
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
// Retrieve eligible food listings for the marketplace
router.get("/", async (req, res) => {
  try {
    const now = new Date();

const listings = await FoodListing.find({
  status: "available",
  pickupDeadlineAt: { $gt: now },
  providerSafetyDeclaration: true,
  packagingCondition: {
    $in: ["intact", "not_applicable"]
  },
  $or: [
    { expiryType: "best_before" },
    {
      expiryType: { $ne: "best_before" },
      expiryAt: { $gt: now }
    }
  ]
}).sort({ createdAt: -1 });

    return res.json(listings);
  } catch (error) {
    console.error("Marketplace listings error:", error);

    return res.status(500).json({
      error: "Unable to retrieve listings"
    });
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
   const now = new Date();

const listing = await FoodListing.findOneAndUpdate(
  {
    _id: id,
    status: "available",
    pickupDeadlineAt: { $gt: now },
    $or: [
      { expiryType: "best_before" },
      {
        expiryType: { $ne: "best_before" },
        expiryAt: { $gt: now }
      }
    ],
    storageRequirement: { $in: storageCapabilities },
    providerSafetyDeclaration: true,
packagingCondition: { $in: ["intact", "not_applicable"] },
  },
  {
    $set: {
      status: "reserved",
      reservedBy: req.institution.institutionName,
      reservedByInstitutionId: req.institution._id,
      reservedAt: now
    },
    $push: {
      collectionHistory: {
        action: "reserved",
        actorInstitutionId: req.institution._id,
        actorRole: "NGO",
        at: now
      }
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

// Provider confirms food is ready for handover
router.patch("/:id/provider-ready", async (req, res) => {
  try {
    if (!["Provider", "Retailer"].includes(req.institution.role)) {
      return res.status(403).json({
        error: "Only the listing provider can confirm readiness"
      });
    }

    const { id } = req.params;

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return res.status(400).json({
        error: "Invalid listing ID"
      });
    }

    const now = new Date();

    const listing = await FoodListing.findOneAndUpdate(
      {
        _id: id,
institutionId: req.institution._id,
status: "reserved",
pickupDeadlineAt: { $gt: now },
$or: [
  { expiryType: "best_before" },
  {
    expiryType: { $ne: "best_before" },
    expiryAt: { $gt: now }
  }
],
providerReadyAt: { $exists: false }
      },
      {
        $set: {
          providerReadyAt: now,
          providerReadyBy: req.institution._id
        },
        $push: {
          collectionHistory: {
            action: "provider_ready",
            actorInstitutionId: req.institution._id,
            actorRole: req.institution.role,
            at: now
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!listing) {
      return res.status(409).json({
        error: "Listing not found, not reserved, expired, or already marked ready"
      });
    }

    return res.json({
      message: "Food marked ready for handover",
      listing
    });
  } catch (error) {
    console.error("Provider readiness error:", error);

    return res.status(500).json({
      error: "Unable to confirm food readiness"
    });
  }
});

// Provider confirms food has been handed over
router.patch("/:id/handover", async (req, res) => {
  try {
    if (!["Provider", "Retailer"].includes(req.institution.role)) {
      return res.status(403).json({
        error: "Only the listing provider can confirm handover"
      });
    }

    const { id } = req.params;

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return res.status(400).json({
        error: "Invalid listing ID"
      });
    }

    const now = new Date();

    const listing = await FoodListing.findOneAndUpdate(
      {
        _id: id,
        institutionId: req.institution._id,
        status: "reserved",
providerReadyAt: { $exists: true },
handoverAt: { $exists: false },
pickupDeadlineAt: { $gt: now },
$or: [
  { expiryType: "best_before" },
  {
    expiryType: { $ne: "best_before" },
    expiryAt: { $gt: now }
  }
]
      },
      {
        $set: {
          handoverAt: now,
          handoverBy: req.institution._id
        },
        $push: {
          collectionHistory: {
            action: "handed_over",
            actorInstitutionId: req.institution._id,
            actorRole: req.institution.role,
            at: now
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!listing) {
      return res.status(409).json({
        error: "Listing is not ready for handover, has expired, or has already been handed over"
      });
    }

    return res.json({
      message: "Food handover confirmed",
      listing
    });
  } catch (error) {
    console.error("Handover confirmation error:", error);

    return res.status(500).json({
      error: "Unable to confirm food handover"
    });
  }
});
// NGO confirms receipt after provider handover
router.patch("/:id/collect", async (req, res) => {
  try {
    if (req.institution.role !== "NGO") {
      return res.status(403).json({
        error: "Only NGOs can confirm food receipt"
      });
    }

    const { id } = req.params;
    const collectedQuantity = Number(req.body.collectedQuantity);

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      return res.status(400).json({
        error: "Invalid listing ID"
      });
    }

    if (
      !Number.isFinite(collectedQuantity) ||
      collectedQuantity <= 0
    ) {
      return res.status(400).json({
        error: "Enter a valid collected quantity"
      });
    }

    const existingListing = await FoodListing.findOne({
  _id: id,
  status: "reserved",
  reservedByInstitutionId: req.institution._id,
  handoverAt: { $exists: true },
  receivedAt: { $exists: false }
});

    if (!existingListing) {
      return res.status(409).json({
        error: "Reservation not found or provider handover has not been confirmed"
      });
    }

    if (collectedQuantity > existingListing.quantity) {
      return res.status(400).json({
        error: "Collected quantity cannot exceed the listed quantity"
      });
    }

    const now = new Date();

    const listing = await FoodListing.findOneAndUpdate(
      {
        _id: id,
        status: "reserved",
        reservedByInstitutionId: req.institution._id,
        handoverAt: { $exists: true },
        receivedAt: { $exists: false },
        quantity: { $gte: collectedQuantity }
      },
      {
        $set: {
          status: "collected",
          collectedQuantity,
          receivedAt: now,
          receivedBy: req.institution._id
        },
        $push: {
          collectionHistory: {
            action: "received",
            actorInstitutionId: req.institution._id,
            actorRole: "NGO",
            at: now,
            quantity: collectedQuantity
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!listing) {
      return res.status(409).json({
        error: "Food receipt was already confirmed or the reservation changed"
      });
    }

    return res.json({
      message: "Food receipt confirmed successfully",
      listing
    });
  } catch (error) {
    console.error("Food receipt confirmation error:", error);

    return res.status(500).json({
      error: "Unable to confirm food receipt"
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
