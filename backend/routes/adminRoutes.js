const express = require("express");
const mongoose = require("mongoose");
const requireAuth = require("../middleware/requireAuth");
const requireAdmin = require("../middleware/requireAdmin");
const Institution = require("../models/Institution");
const AuditLog = require("../models/AuditLog");
const FoodListing = require("../models/FoodListing");
const MealRecord = require("../models/MealRecord");
const router = express.Router();
const { AI_SERVICE_URL } = require("../config");


// Protect every endpoint in this router.
router.use(requireAuth, requireAdmin);

router.get("/health", (req, res) => {
  return res.json({
    status: "ok",
    service: "FoodWise Admin API",
    administrator: req.institution.institutionName
  });
});


router.get("/users", async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
    );

    const { role, status } = req.query;
    const search = String(req.query.search || "").trim();

    const filter = {};

    if (role) {
      if (!["Provider", "Retailer", "NGO", "Admin"].includes(role)) {
        return res.status(400).json({ error: "Invalid role filter" });
      }
      filter.role = role;
    }

    if (status) {
      if (!["active", "suspended"].includes(status)) {
        return res.status(400).json({ error: "Invalid status filter" });
      }
      filter.accountStatus = status;
    }

    if (search) {
      if (search.length > 100) {
        return res.status(400).json({ error: "Search is too long" });
      }

      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { institutionName: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } }
      ];
    }

    const [users, total] = await Promise.all([
      Institution.find(filter)
        .select(
          "institutionName role institutionType email accountStatus createdAt updatedAt"
        )
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Institution.countDocuments(filter)
    ]);

    return res.json({
      users: users.map(user => ({
        ...user,
        accountStatus: user.accountStatus || "active"
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Admin user-list error:", error);
    return res.status(500).json({
      error: "Could not retrieve user accounts"
    });
  }
});

router.patch("/users/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    // Validate account ID.
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: "Invalid account ID"
      });
    }

    // Only active and suspended are permitted.
    if (!["active", "suspended"].includes(status)) {
      return res.status(400).json({
        error: "Status must be active or suspended"
      });
    }

    // Require an explanation for the administrative action.
    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 500
    ) {
      return res.status(400).json({
        error: "A reason between 1 and 500 characters is required"
      });
    }

    // Prevent administrators from changing their own status.
    if (String(req.institution._id) === id) {
      return res.status(403).json({
        error: "You cannot change your own account status"
      });
    }

    const target = await Institution.findById(id);

    if (!target) {
      return res.status(404).json({
        error: "Account not found"
      });
    }

    // Protect all administrator accounts.
    if (target.role === "Admin") {
      return res.status(403).json({
        error: "Administrator accounts cannot be changed here"
      });
    }

    if (!["Provider", "Retailer", "NGO"].includes(target.role)) {
      return res.status(400).json({
        error: "Unsupported account role"
      });
    }

    const previousStatus = target.accountStatus || "active";

    if (previousStatus === status) {
      return res.status(409).json({
        error: `Account is already ${status}`
      });
    }

    // Update only if the account still has its previously-read status.
   const statusConditions = previousStatus === "active"
  ? [
      { accountStatus: "active" },
      { accountStatus: { $exists: false } }
    ]
  : [
      { accountStatus: previousStatus }
    ];

const updatedUser = await Institution.findOneAndUpdate(
  {
    _id: target._id,
    role: target.role,
    $or: statusConditions
  },
      {
        $set: { accountStatus: status }
      },
      {
        new: true,
        runValidators: true
      }
    ).select(
      "institutionName role email accountStatus"
    );

    if (!updatedUser) {
      return res.status(409).json({
        error: "Account status changed. Refresh and try again."
      });
    }

    // Record the successful administrative action.
    try {
      await AuditLog.create({
        actorId: req.institution._id,
        actorName: req.institution.institutionName,
        targetUserId: updatedUser._id,
        targetInstitutionName: updatedUser.institutionName,
        targetEmail: updatedUser.email,
        targetRole: updatedUser.role,
        action: status === "suspended"
          ? "ACCOUNT_SUSPENDED"
          : "ACCOUNT_REACTIVATED",
        reason: reason.trim()
      });
    } catch (auditError) {
      // Roll back the account status if the audit record cannot be saved.
      const rollbackUpdate = target.accountStatus
        ? { $set: { accountStatus: previousStatus } }
        : { $unset: { accountStatus: 1 } };

      await Institution.updateOne(
        {
          _id: updatedUser._id,
          accountStatus: status
        },
        rollbackUpdate
      );

      throw auditError;
    }

    return res.json({
      message: status === "suspended"
        ? "Account suspended successfully"
        : "Account reactivated successfully",
      user: updatedUser
    });
  } catch (error) {
    console.error("Admin account-status error:", error);

    return res.status(500).json({
      error: "Could not update account status"
    });
  }
});
router.get("/audit-logs", async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
    );

    const filter = {};

    if (req.query.action) {
      if (![
        "ACCOUNT_SUSPENDED",
        "ACCOUNT_REACTIVATED"
      ].includes(req.query.action)) {
        return res.status(400).json({
          error: "Invalid audit action filter"
        });
      }

      filter.action = req.query.action;
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .select(
          "actorName targetInstitutionName targetEmail targetRole action reason createdAt"
        )
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      AuditLog.countDocuments(filter)
    ]);

    return res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Admin audit-log error:", error);

    return res.status(500).json({
      error: "Could not retrieve audit logs"
    });
  }
});
router.get("/monitoring", async (req, res) => {
  try {
   const aiHealthPromise = fetch(`${AI_SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(3000)
    })
      .then(async (response) => {
        if (!response.ok) {
          return {
            status: "unavailable",
            model: null
          };
        }

        const data = await response.json();

        return {
          status: data.status === "ok" ? "online" : "unavailable",
          model: data.model || null
        };
      })
      .catch(() => ({
        status: "unavailable",
        model: null
      }));

    const [
      totalAccounts,
      activeAccounts,
      suspendedAccounts,
      providerCount,
      retailerCount,
      ngoCount,
      adminCount,
      availableListings,
      reservedListings,
      collectedListings,
      expiredListings,
      suspensionEvents,
      reactivationEvents,
      aiService
    ] = await Promise.all([
      Institution.countDocuments(),

      Institution.countDocuments({
        $or: [
          { accountStatus: "active" },
          { accountStatus: { $exists: false } }
        ]
      }),

      Institution.countDocuments({
        accountStatus: "suspended"
      }),

      Institution.countDocuments({ role: "Provider" }),
      Institution.countDocuments({ role: "Retailer" }),
      Institution.countDocuments({ role: "NGO" }),
      Institution.countDocuments({ role: "Admin" }),

      FoodListing.countDocuments({ status: "available" }),
      FoodListing.countDocuments({ status: "reserved" }),
      FoodListing.countDocuments({ status: "collected" }),
      FoodListing.countDocuments({ status: "expired" }),

      AuditLog.countDocuments({ action: "ACCOUNT_SUSPENDED" }),
      AuditLog.countDocuments({ action: "ACCOUNT_REACTIVATED" }),

      aiHealthPromise
    ]);

    return res.json({
      services: {
        backend: "online",
        database: mongoose.connection.readyState === 1
          ? "online"
          : "offline",
        ai: aiService
      },

      accounts: {
        total: totalAccounts,
        active: activeAccounts,
        suspended: suspendedAccounts,
        byRole: {
          providers: providerCount,
          retailers: retailerCount,
          ngos: ngoCount,
          admins: adminCount
        }
      },

      listings: {
        available: availableListings,
        reserved: reservedListings,
        collected: collectedListings,
        expired: expiredListings
      },

      auditActivity: {
        suspensions: suspensionEvents,
        reactivations: reactivationEvents
      },

      checkedAt: new Date()
    });
  } catch (error) {
    console.error("Admin monitoring error:", error);

    return res.status(500).json({
      error: "Could not retrieve platform monitoring data"
    });
  }
});

router.get("/impact-analytics", async (req, res) => {
  try {
    const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

    const toDate = (value) => {
      if (!DATE_PATTERN.test(value)) return null;

      const date = new Date(`${value}T00:00:00.000Z`);

      return date.toISOString().slice(0, 10) === value
        ? date
        : null;
    };

    const today = new Date().toISOString().slice(0, 10);
    const defaultStart = new Date();
    defaultStart.setUTCDate(defaultStart.getUTCDate() - 29);
    const defaultFrom = defaultStart.toISOString().slice(0, 10);

    const from = req.query.from || defaultFrom;
    const to = req.query.to || today;

    const startDate = toDate(from);
    const endDate = toDate(to);

    if (!startDate || !endDate || from > to) {
      return res.status(400).json({
        error: "Provide valid dates in YYYY-MM-DD format. Start date must not exceed end date."
      });
    }

    const endExclusive = new Date(endDate);
    endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);

    const receivedFilter = {
      status: "collected",
      receivedAt: {
        $gte: startDate,
        $lt: endExclusive
      },
      collectedQuantity: { $gt: 0 }
    };

    const createdFilter = {
      createdAt: {
        $gte: startDate,
        $lt: endExclusive
      }
    };

    const [
      receivedByUnit,
      dailyTrend,
      sourceBreakdown,
      topProviders,
      topNgos,
      listingCounts
    ] = await Promise.all([

      // Actual food received, separated by unit.
      FoodListing.aggregate([
        { $match: receivedFilter },
        {
          $group: {
            _id: "$unit",
            quantity: { $sum: "$collectedQuantity" },
            listings: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Daily collection trend, separated by unit.
      FoodListing.aggregate([
        { $match: receivedFilter },
        {
          $group: {
            _id: {
              date: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$receivedAt",
                  timezone: "UTC"
                }
              },
              unit: "$unit"
            },
            quantity: { $sum: "$collectedQuantity" },
            listings: { $sum: 1 }
          }
        },
        { $sort: { "_id.date": 1, "_id.unit": 1 } }
      ]),

      // Contribution by food source.
      FoodListing.aggregate([
        { $match: receivedFilter },
        {
          $group: {
            _id: {
              sourceType: "$sourceType",
              unit: "$unit"
            },
            quantity: { $sum: "$collectedQuantity" },
            listings: { $sum: 1 }
          }
        },
        { $sort: { "_id.sourceType": 1 } }
      ]),

      // Top providers and retailers.
      FoodListing.aggregate([
        { $match: receivedFilter },
        {
          $group: {
            _id: {
              institutionId: "$institutionId",
              unit: "$unit"
            },
            quantity: { $sum: "$collectedQuantity" },
            listings: { $sum: 1 }
          }
        },
        {
          $lookup: {
            from: "institutions",
            localField: "_id.institutionId",
            foreignField: "_id",
            as: "institution"
          }
        },
        {
          $unwind: {
            path: "$institution",
            preserveNullAndEmptyArrays: true
          }
        },
        {
          $project: {
            _id: 0,
            institutionName: {
              $ifNull: [
                "$institution.institutionName",
                "Unknown institution"
              ]
            },
            role: "$institution.role",
            unit: "$_id.unit",
            quantity: 1,
            listings: 1
          }
        },
        { $sort: { quantity: -1 } },
        { $limit: 10 }
      ]),

      // Top NGOs by actual received quantity.
      FoodListing.aggregate([
        { $match: receivedFilter },
        {
          $group: {
            _id: {
              institutionId: "$receivedBy",
              unit: "$unit"
            },
            quantity: { $sum: "$collectedQuantity" },
            listings: { $sum: 1 }
          }
        },
        {
          $lookup: {
            from: "institutions",
            localField: "_id.institutionId",
            foreignField: "_id",
            as: "ngo"
          }
        },
        {
          $unwind: {
            path: "$ngo",
            preserveNullAndEmptyArrays: true
          }
        },
        {
          $project: {
            _id: 0,
            institutionName: {
              $ifNull: [
                "$ngo.institutionName",
                "Unknown NGO"
              ]
            },
            unit: "$_id.unit",
            quantity: 1,
            listings: 1
          }
        },
        { $sort: { quantity: -1 } },
        { $limit: 10 }
      ]),

      // Listings created during the selected period.
      FoodListing.aggregate([
        { $match: createdFilter },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    return res.json({
      period: {
        from,
        to,
        timezone: "UTC"
      },
      rescuedFood: {
        byUnit: receivedByUnit,
        totalReceivedListings: receivedByUnit.reduce(
          (sum, item) => sum + item.listings,
          0
        )
      },
      dailyTrend,
      sourceBreakdown,
      topProviders,
      topNgos,
      listingActivity: listingCounts
    });

  } catch (error) {
    console.error("Admin impact analytics error:", error);

    return res.status(500).json({
      error: "Could not retrieve impact analytics"
    });
  }
});

router.get("/forecast-performance", async (req, res) => {
  try {
    const records = await MealRecord.find({})
      .sort({ mealDate: 1 })
      .lean();

    const institutions = await Institution.find({})
      .select("_id institutionName role")
      .lean();

    const institutionMap = new Map(
      institutions.map((institution) => [
        String(institution._id),
        institution
      ])
    );

    const byUnit = {};
    const byMealType = {};
    const byDate = {};
    const providerTotals = {};

    let totalHeadcount = 0;
    let totalRecords = records.length;

    for (const record of records) {
      const unit = record.unit;
      const mealType = record.mealType;
      const date = new Date(record.mealDate)
        .toISOString()
        .slice(0, 10);

      if (!byUnit[unit]) {
        byUnit[unit] = {
          unit,
          records: 0,
          headcount: 0,
          prepared: 0,
          consumed: 0,
          surplus: 0
        };
      }

      const unitGroup = byUnit[unit];
      unitGroup.records += 1;
      unitGroup.headcount += record.headcount;
      unitGroup.prepared += record.preparedQuantity;
      unitGroup.consumed += record.consumedQuantity;
      unitGroup.surplus += record.remainingQuantity;

      const mealKey = `${mealType}-${unit}`;

      if (!byMealType[mealKey]) {
        byMealType[mealKey] = {
          mealType,
          unit,
          records: 0,
          prepared: 0,
          consumed: 0,
          surplus: 0
        };
      }

      const mealGroup = byMealType[mealKey];
      mealGroup.records += 1;
      mealGroup.prepared += record.preparedQuantity;
      mealGroup.consumed += record.consumedQuantity;
      mealGroup.surplus += record.remainingQuantity;

      if (!byDate[date]) {
        byDate[date] = {};
      }

      if (!byDate[date][unit]) {
        byDate[date][unit] = {
          date,
          unit,
          records: 0,
          prepared: 0,
          consumed: 0,
          surplus: 0
        };
      }

      const dateGroup = byDate[date][unit];
      dateGroup.records += 1;
      dateGroup.prepared += record.preparedQuantity;
      dateGroup.consumed += record.consumedQuantity;
      dateGroup.surplus += record.remainingQuantity;

      const institutionId = String(record.institutionId);
      const institution = institutionMap.get(institutionId);

      if (!providerTotals[institutionId]) {
        providerTotals[institutionId] = {
          institutionId,
          institutionName: institution?.institutionName || "Unknown institution",
          records: 0,
          headcount: 0
        };
      }

      providerTotals[institutionId].records += 1;
      providerTotals[institutionId].headcount += record.headcount;

      totalHeadcount += record.headcount;
    }

    const roundGroup = (group) => ({
      ...group,
      prepared: Number(group.prepared.toFixed(2)),
      consumed: Number(group.consumed.toFixed(2)),
      surplus: Number(group.surplus.toFixed(2)),
      consumptionRate: group.prepared > 0
        ? Number(((group.consumed / group.prepared) * 100).toFixed(2))
        : 0,
      surplusRate: group.prepared > 0
        ? Number(((group.surplus / group.prepared) * 100).toFixed(2))
        : 0
    });

    const unitSummary = Object.values(byUnit).map(roundGroup);
    const mealSummary = Object.values(byMealType).map(roundGroup);

    const dailyTrend = Object.values(byDate)
      .flatMap((groups) => Object.values(groups))
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(roundGroup);

    const topProviders = Object.values(providerTotals)
      .sort((a, b) => b.records - a.records)
      .slice(0, 10);

    const firstRecord = records[0];
    const lastRecord = records[records.length - 1];

    let aiStatus = {
      status: "offline",
      model: "unavailable"
    };

    try {
      const aiResponse = await fetch(
        "http://127.0.0.1:5000/api/ai/health",
        { signal: AbortSignal.timeout(3000) }
      );

      if (aiResponse.ok) {
        const health = await aiResponse.json();
        aiStatus = {
          status: health.status || "unknown",
          model: health.model || "unknown"
        };
      }
    } catch (error) {
      console.error("AI health check failed:", error.message);
    }

    return res.json({
      summary: {
        totalRecords,
        totalHeadcount,
        institutionsContributing: Object.keys(providerTotals).length,
        firstRecordDate: firstRecord?.mealDate || null,
        lastRecordDate: lastRecord?.mealDate || null
      },
      aiStatus,
      byUnit: unitSummary,
      byMealType: mealSummary,
      dailyTrend,
      topProviders
    });
  } catch (error) {
    console.error("Forecast performance error:", error);

    return res.status(500).json({
      message: "Failed to load forecast performance analytics"
    });
  }
});

module.exports = router;