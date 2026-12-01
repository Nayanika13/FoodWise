function matchListings(listings, preferences = {}) {
  const acceptedTypes = preferences.acceptedFoodTypes || [];
  const pricePreference = preferences.pricePreference || "both";
  const requiredQuantity = Number(preferences.requiredQuantity) || 0;
  const preferredUnit = preferences.preferredUnit || "";
  const serviceArea = (preferences.serviceArea || "").trim().toLowerCase();

 return listings
  .filter((listing) => {
    const now = new Date();

    // Exclude listings that are not available
    if (listing.status !== "available") {
      return false;
    }

    // Require a valid future pickup deadline
    const pickupDeadline = new Date(listing.pickupDeadlineAt);

    if (
      !listing.pickupDeadlineAt ||
      Number.isNaN(pickupDeadline.getTime()) ||
      pickupDeadline <= now
    ) {
      return false;
    }

    // Require provider safety declaration
    if (listing.providerSafetyDeclaration !== true) {
      return false;
    }

    // Exclude damaged or unknown packaging
    if (
      !["intact", "not_applicable"].includes(
        listing.packagingCondition
      )
    ) {
      return false;
    }

    // Enforce use-by expiry, but distinguish best-before
    const expiryDate = new Date(listing.expiryAt);

    if (
      listing.expiryType !== "best_before" &&
      (
        Number.isNaN(expiryDate.getTime()) ||
        expiryDate <= now
      )
    ) {
      return false;
    }

    if (
      acceptedTypes.length > 0 &&
      !acceptedTypes.includes(listing.foodType)
    ) {
      return false;
    }

    const offerType =
      listing.retailOfferType === "discounted" ? "discounted" : "free";

    if (pricePreference === "free" && offerType !== "free") {
      return false;
    }

    if (pricePreference === "discounted" && offerType !== "discounted") {
      return false;
    }

    // Exclude unknown or incompatible storage
    const storageCapabilities = preferences.storageCapabilities || [];

    if (
      !listing.storageRequirement ||
      !storageCapabilities.includes(listing.storageRequirement)
    ) {
      return false;
    }

    return true;
  })
    .map((listing) => {
      let score = 0;
      let possible = 0;
      const reasons = [];

      if (acceptedTypes.length > 0) {
        possible += 30;
        score += 30;
        reasons.push("Food type matches");
      }

      if (requiredQuantity > 0) {
        possible += 30;

        if (listing.unit === preferredUnit) {
          const ratio = Math.min(
            Number(listing.quantity) / requiredQuantity,
            1
          );

          score += Math.round(ratio * 30);
          reasons.push(
            ratio >= 1
              ? "Required quantity available"
              : "Partial quantity available"
          );
        } else {
          reasons.push("Quantity unit differs");
        }
      }

      if (serviceArea) {
        possible += 20;

        const address = (listing.pickupAddress || "").toLowerCase();

        if (address.includes(serviceArea)) {
          score += 20;
          reasons.push("Pickup area matches");
        }
      }

      if (pricePreference !== "both") {
        possible += 10;
        score += 10;
        reasons.push("Offer preference matches");
      }

          possible += 10;
      score += 10;
      reasons.push("Storage requirement compatible");

    possible += 10;

const hoursRemaining =
  (new Date(listing.pickupDeadlineAt).getTime() - Date.now()) /
  (1000 * 60 * 60);

if (hoursRemaining <= 24) {
  score += 10;
  reasons.push("Urgent pickup: deadline within 24 hours");
} else if (hoursRemaining <= 48) {
  score += 5;
  reasons.push("Pickup deadline within 48 hours");
}
      return {
        listing,
        matchScore: Math.round((score / possible) * 100),
        reasons
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

module.exports = matchListings;