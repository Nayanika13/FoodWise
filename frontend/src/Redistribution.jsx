import { useEffect, useState } from "react";
import "./SurplusListings.css";
import NgoPreferences from "./NgoPreferences";


const API = "http://localhost:5000/api/listings";
const BACKEND = "http://localhost:5000";

function getFoodPhotos(food) {
  if (Array.isArray(food.photoUrls) && food.photoUrls.length > 0) {
    return food.photoUrls;
  }

  return food.photoUrl ? [food.photoUrl] : [];
}

function FoodPhoto({ food, gallery = false }) {
  const [activePhoto, setActivePhoto] = useState(null);
  const photos = getFoodPhotos(food);

  useEffect(() => {
    if (!activePhoto) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setActivePhoto(null);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [activePhoto]);

  if (photos.length === 0) return null;

  const BACKEND = "http://localhost:5000";

  const photoUrl = (url) =>
    url.startsWith("http") ? url : `${BACKEND}${url}`;

  const visiblePhotos = gallery ? photos : [photos[0]];

  return (
    <>
      <div
        className={
          gallery ? "food-photo-gallery" : "food-card-photo-wrapper"
        }
      >
        {visiblePhotos.map((url, index) => (
          <button
            key={`${url}-${index}`}
            type="button"
            className="food-photo-trigger"
           onClick={(e) => {
  e.preventDefault();
  e.stopPropagation();
  setActivePhoto(url);
}}
            aria-label={`Enlarge ${food.foodName} photo ${index + 1}`}
          >
            <img
              className={gallery ? undefined : "food-card-photo"}
              src={photoUrl(url)}
              alt={`${food.foodName} photo ${index + 1}`}
              loading="lazy"
            />
          </button>
        ))}
      </div>

      {activePhoto && (
        <div
          className="food-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Full-size food photo"
          onClick={() => setActivePhoto(null)}
        >
          <div
            className="food-lightbox-content"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="food-lightbox-close"
              onClick={() => setActivePhoto(null)}
              aria-label="Close enlarged photo"
              autoFocus
            >
              ×
            </button>

            <img
              src={photoUrl(activePhoto)}
              alt={food.foodName}
              className="food-lightbox-image"
            />
          </div>
        </div>
      )}
    </>
  );
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "Not provided";
}

function RetailOffer({ food }) {
  if (food.sourceType !== "retailer") return null;

  return (
    <p className="retail-offer">
      <strong>Retail offer:</strong>{" "}
      {food.retailOfferType === "free"
        ? "Free donation"
        : food.retailOfferType === "discounted"
        ? `Discounted: ₹${food.discountedPrice} (original ₹${food.originalPrice})`
        : "Retail offer not specified"}
    </p>
  );
}
function FoodDetails({ food, showContact = false }) {
  return (
    <>
      <FoodPhoto food={food} gallery />

      <p><strong>Food:</strong> {food.foodName}</p>
      <p><strong>Quantity:</strong> {food.quantity} {food.unit}</p>
      <p><strong>Food type:</strong> {food.foodType || "Not provided"}</p>
      <p>
  <strong>Storage requirement:</strong>{" "}
  {food.storageRequirement || "Not specified"}
</p>
      <p><strong>Source:</strong> {food.sourceName} ({food.sourceType})</p>
      <RetailOffer food={food} />
    <p>
  <strong>
    {food.sourceType === "retailer" ? "Manufacture date:" : "Cooking date:"}
  </strong>{" "}
  {food.cookedAt
    ? new Date(food.cookedAt).toLocaleDateString()
    : "Not provided"}
</p>

<p>
  <strong>Expiry date:</strong>{" "}
  {food.expiryAt
    ? new Date(food.expiryAt).toLocaleDateString()
    : "Not provided"}
</p>
      <p><strong>Pickup address:</strong> {food.pickupAddress || "Not provided"}</p>

      {showContact && (
        <>
          <p><strong>Contact person:</strong> {food.contactName || "Not provided"}</p>
          <p><strong>Phone:</strong> {food.contactPhone || "Not provided"}</p>
        </>
      )}
    </>
  );
}

const overlayStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(0, 0, 0, 0.5)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "16px",
  zIndex: 1000
};

const modalStyle = {
  background: "#fff",
  borderRadius: "16px",
  padding: "24px",
  width: "100%",
  maxWidth: "520px",
  maxHeight: "85vh",
  overflowY: "auto",
  boxSizing: "border-box"
};

export default function Redistribution({ view, institution }) {
  const ngoName =
    institution?.institutionName || institution?.name || "";
  const [available, setAvailable] = useState([]);
  const [reserved, setReserved] = useState([]);
  const [collected, setCollected] = useState([]);
  const [collectionQuantities, setCollectionQuantities] = useState({});
  const [matches, setMatches] = useState([]);
const [matchError, setMatchError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
const [loading, setLoading] = useState(true);
const [loadError, setLoadError] = useState("");
  const [selectedFood, setSelectedFood] = useState(null);
  const [confirmFood, setConfirmFood] = useState(null);
  const [search, setSearch] = useState("");
const [sourceFilter, setSourceFilter] = useState("all");
const [typeFilter, setTypeFilter] = useState("all");
const [storageFilter, setStorageFilter] = useState("all");

const filteredAvailable = available.filter((food) => {
  const term = search.trim().toLowerCase();

  const matchesSearch =
    !term ||
    `${food.foodName || ""} ${food.sourceName || ""}`
      .toLowerCase()
      .includes(term);

  const matchesSource =
    sourceFilter === "all" || food.sourceType === sourceFilter;

  const matchesType =
    typeFilter === "all" || food.foodType === typeFilter;

const matchesStorage =
  storageFilter === "all" ||
  food.storageRequirement === storageFilter;

return (
  matchesSearch &&
  matchesSource &&
  matchesType &&
  matchesStorage
);
});
async function loadListings() {
  setLoading(true);
  setLoadError("");

  try {
    const token = sessionStorage.getItem("foodwiseToken");

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    const [availableResponse, reservedResponse, collectedResponse] =
      await Promise.all([
        fetch(API, { headers }),
        fetch(`${API}/reserved`, { headers }),
        fetch(`${API}/collected`, { headers }),
      ]);

    const [availableData, reservedData, collectedData] =
      await Promise.all([
        availableResponse.json(),
        reservedResponse.json(),
        collectedResponse.json(),
      ]);

    if (!availableResponse.ok) {
      throw new Error(
        availableData.error || "Failed to load available listings"
      );
    }

    if (!reservedResponse.ok) {
      throw new Error(
        reservedData.error || "Failed to load reserved listings"
      );
    }

    if (!collectedResponse.ok) {
      throw new Error(
        collectedData.error || "Failed to load collected listings"
      );
    }

    setAvailable(
      Array.isArray(availableData) ? availableData : []
    );
    setReserved(
      Array.isArray(reservedData) ? reservedData : []
    );
      setCollected(
      Array.isArray(collectedData) ? collectedData : []
    );

    // Load NGO recommendations separately.
    try {
      const matchResponse = await fetch(
        "http://localhost:5000/api/ngo-matches",
        { headers }
      );

      const matchData = await matchResponse.json();

      if (!matchResponse.ok) {
        throw new Error(
          matchData.error || "Unable to load recommendations"
        );
      }

      setMatches(
        Array.isArray(matchData.matches) ? matchData.matches : []
      );
      setMatchError("");
    } catch (error) {
      setMatches([]);
      setMatchError(
        error.message || "Unable to load recommendations"
      );
    }

    return true;
  } catch (error) {
    setLoadError(error.message || "Unable to load listings");
    return false;
  } finally {
    setLoading(false);
  }
}
  useEffect(() => {
    loadListings();
  }, []);
useEffect(() => {
  function handleEscape(event) {
    if (event.key !== "Escape" || busy) return;

    if (confirmFood) {
      setConfirmFood(null);
      setMessage("");
    } else if (selectedFood) {
      setSelectedFood(null);
    }
  }

  window.addEventListener("keydown", handleEscape);

  return () => {
    window.removeEventListener("keydown", handleEscape);
  };
}, [confirmFood, selectedFood, busy]);
useEffect(() => {
  if (!selectedFood && !confirmFood) return;

  const previousFocus = document.activeElement;

  const dialog = document.querySelector(
    '[role="dialog"][aria-modal="true"]'
  );

  if (!dialog) return;

  const focusable = dialog.querySelectorAll(
    'button:not([disabled]), input:not([disabled]), a[href]'
  );

  if (focusable.length === 0) return;

  focusable[0].focus();

  function handleTab(event) {
    if (event.key !== "Tab") return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  dialog.addEventListener("keydown", handleTab);

  return () => {
    dialog.removeEventListener("keydown", handleTab);

    if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
      previousFocus.focus();
    }
  };
}, [selectedFood, confirmFood]);
  async function reserveFood(id) {
    if (!ngoName.trim()) {
      setMessage("Enter an NGO name first.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
    const res = await fetch(`${API}/${id}/reserve`, {
  method: "PATCH",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${sessionStorage.getItem("foodwiseToken")}`
  },
  body: JSON.stringify({ ngoName: ngoName.trim() })
});

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || data.error || "Reservation failed");
      }

      setConfirmFood(null);
      setSelectedFood(null);
      const refreshed = await loadListings();

setMessage(
  refreshed
    ? "Food reserved successfully."
    : "Reservation confirmed, but the listing refresh failed."
);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function collectFood(food) {
  const collectedQuantity = Number(
    collectionQuantities[food._id]
  );

  if (
    !Number.isFinite(collectedQuantity) ||
    collectedQuantity <= 0 ||
    collectedQuantity > Number(food.quantity)
  ) {
    setMessage(
      `Enter a quantity greater than 0 and no more than ${food.quantity} ${food.unit}.`
    );
    return;
  }

  setBusy(true);
  setMessage("");

  try {
    const res = await fetch(`${API}/${food._id}/collect`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionStorage.getItem("foodwiseToken")}`,
      },
      body: JSON.stringify({ collectedQuantity }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "Collection failed");
    }

    const refreshed = await loadListings();

    setCollectionQuantities((previous) => {
      const updated = { ...previous };
      delete updated[food._id];
      return updated;
    });

    setMessage(
      refreshed
        ? "Food receipt confirmed successfully."
        : "Collection confirmed, but the listing refresh failed."
    );
  } catch (error) {
    setMessage(error.message);
  } finally {
    setBusy(false);
  }
}

  return (
    <section className="listing-panel redistribution-panel">
     <h2>
  {view === "marketplace"
    ? "NGO Marketplace"
    : view === "claims"
    ? "My Claims"
    : "Collections"}
  {" – "}
  {ngoName || "NGO Workspace"}
</h2>

{loading && (
  <p role="status">Loading marketplace listings...</p>
)}

{loadError && (
  <div className="fw-empty-state" role="alert">
    <h3>Unable to load listings</h3>
    <p>{loadError}</p>
    <button
      type="button"
      disabled={loading || busy}
      onClick={loadListings}
    >
      Try again
    </button>
  </div>
)}

{message && <p role="status">{message}</p>}
{view === "marketplace" && (
  <>
   <NgoPreferences onSaved={loadListings} />

    <div className="fw-section-heading">
      <div>
        <h2>Recommended for You</h2>
        <p>
          Available food ranked according to your NGO's preferences.
        </p>
      </div>

      <span className="fw-data-label">
        {matches.length} matches
      </span>
    </div>

    {matchError && (
      <p role="alert">{matchError}</p>
    )}

    {!loading && !matchError && matches.length === 0 && (
      <div className="fw-empty-state">
        <h3>No recommendations yet</h3>
        <p>
          Save your NGO preferences or check back when new food
          becomes available.
        </p>
      </div>
    )}

    <div className="redistribution-cards">
      {matches.map(({ listing: food, matchScore, reasons }) => (
        <div className="card" key={food._id}>
          <FoodPhoto food={food} />

          <div className="food-card-heading">
            <div>
              <h4>{food.foodName}</h4>
              <span className="food-card-source">
                {food.sourceName}
              </span>
            </div>

            <span className="fw-data-label">
              {matchScore}% match
            </span>
          </div>

        <div className="food-card-quantity">
  <span>Quantity</span>
  <strong>{food.quantity} {food.unit}</strong>
</div>

<div className="fw-match-storage">
  <strong>Storage</strong>
  <span>
    {food.storageRequirement || "Not specified"}
  </span>
</div>

{reasons?.length > 0 && (
  <div className="fw-match-reasons">
    <strong>Why this matches</strong>

    <div className="fw-match-tags">
      {reasons.map((reason) => (
        <span className="fw-match-tag" key={reason}>
          {reason}
        </span>
      ))}
    </div>
  </div>
)}
          <RetailOffer food={food} />

          <button
            type="button"
            onClick={() => setSelectedFood(food)}
          >
            View Details
          </button>
        </div>
      ))}
    </div>

    <div className="fw-section-heading">
  <div>
    <h2>Available Food</h2>
    <p>Discover surplus food ready for redistribution.</p>
  </div>
  <span className="fw-data-label">
    {filteredAvailable.length} listings
  </span>
</div>

<div className="fw-market-filters">
  <input
    type="search"
    aria-label="Search food listings"
    placeholder="Search food or provider..."
    value={search}
    onChange={(e) => setSearch(e.target.value)}
  />

  <select
    aria-label="Filter by source"
    value={sourceFilter}
    onChange={(e) => setSourceFilter(e.target.value)}
  >
    <option value="all">All sources</option>
    <option value="mess">Mess</option>
    <option value="caterer">Caterer</option>
    <option value="retailer">Retailer</option>
  </select>

  <select
    aria-label="Filter by food type"
    value={typeFilter}
    onChange={(e) => setTypeFilter(e.target.value)}
  >
    <option value="all">All food types</option>
    <option value="veg">Vegetarian</option>
    <option value="non-veg">Non-vegetarian</option>
    <option value="vegan">Vegan</option>
    <option value="other">Other</option>
  </select>
  <select
  aria-label="Filter by storage requirement"
  value={storageFilter}
  onChange={(e) => setStorageFilter(e.target.value)}
>
  <option value="all">All storage types</option>
  <option value="ambient">Ambient</option>
  <option value="chilled">Chilled</option>
  <option value="frozen">Frozen</option>
</select>
</div>

{filteredAvailable.length === 0 && (
  <div className="fw-empty-state">
    <h3>No matching listings</h3>
    <p>Try a different search or change your filters.</p>
  </div>
)}
      <div className="redistribution-cards">
      {filteredAvailable.map((food) => (
          <div className="card" key={food._id}>
            <FoodPhoto food={food} />

            <div className="food-card-heading">
              <div>
                <h4>{food.foodName}</h4>
                <span className="food-card-source">
                  {food.sourceName}
                </span>
              </div>
            </div>

            <div className="food-card-quantity">
              <span>Quantity</span>
              <strong>{food.quantity} {food.unit}</strong>
            </div>
<RetailOffer food={food} />
            <button onClick={() => setSelectedFood(food)}>
              View Details
            </button>
          </div>
        ))}
      </div>
  </>
)}
     {view === "claims" && (
  <>
    <h3>My Reserved Food</h3>

      {reserved.length === 0 && <p>No reserved listings.</p>}

      <div className="redistribution-cards">
        {reserved.map((food) => (
          <div className="card" key={food._id}>
            <FoodPhoto food={food} />

            <div className="food-card-heading">
              <div>
                <h4>{food.foodName}</h4>
                <span className="food-card-source">
                  Reserved by: {food.reservedBy}
                </span>
              </div>
            </div>

            <div className="food-card-quantity">
              <span>Quantity</span>
              <strong>{food.quantity} {food.unit}</strong>
            </div>
<RetailOffer food={food} />
           <p>
  <strong>Pickup address:</strong>{" "}
  {food.pickupAddress || "Not provided"}
</p>

{food.pickupAddress && (
  <a
    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(food.pickupAddress)}`}
    target="_blank"
    rel="noopener noreferrer"
    className="pickup-action-link"
  >
    Open pickup location in Maps
  </a>
)}
            <p><strong>Contact person:</strong> {food.contactName || "Not provided"}</p>
            <p>
  <strong>Phone:</strong>{" "}
  {food.contactPhone ? (
    <a
      href={`tel:${food.contactPhone.replace(/[^\d+]/g, "")}`}
      className="pickup-action-link"
    >
      {food.contactPhone}
    </a>
  ) : (
    "Not provided"
  )}
</p>

           {food.handoverAt ? (
  <div className="collection-confirmation">
    <label>
      Actual quantity received ({food.unit})
      <input
        type="number"
        min="0.01"
        max={food.quantity}
        step="0.01"
        value={collectionQuantities[food._id] || ""}
        onChange={(event) =>
          setCollectionQuantities((previous) => ({
            ...previous,
            [food._id]: event.target.value,
          }))
        }
        placeholder={`Maximum ${food.quantity}`}
      />
    </label>

    <button
      type="button"
      disabled={busy}
      onClick={() => collectFood(food)}
    >
      Confirm Receipt
    </button>
  </div>
) : (
  <p role="status">
    Awaiting provider handover confirmation.
  </p>
)}
          </div>
        ))}
      </div>
      
    </>
  )}

 {view === "collections" && (
  <>
    <div className="fw-section-heading">
      <div>
        <h2>Collection History</h2>
        <p>Food successfully collected by your organisation.</p>
      </div>

      <span className="fw-data-label">
        {collected.length} collected
      </span>
    </div>

    {!loading && !loadError && collected.length === 0 && (
      <div className="fw-empty-state">
        <h3>No collections yet</h3>
        <p>
          Food marked as collected from Claims will appear here.
        </p>
      </div>
    )}

    <div className="redistribution-cards">
      {collected.map((food) => (
        <div className="card" key={food._id}>
          <FoodPhoto food={food} />

          <div className="food-card-heading">
            <div>
              <h4>{food.foodName}</h4>
              <span className="food-card-source">
                {food.sourceName}
              </span>
            </div>
          </div>

          <div className="food-card-quantity">
            <span>Quantity collected</span>
            <strong>
              {food.collectedQuantity ?? food.quantity} {food.unit}
            </strong>
          </div>

          <p>
            <strong>Status:</strong> Collected
          </p>

          {food.receivedAt && (
  <p>
    <strong>Received on:</strong>{" "}
    {new Date(food.receivedAt).toLocaleString()}
  </p>
)}
{Array.isArray(food.collectionHistory) &&
  food.collectionHistory.length > 0 && (
    <div className="collection-timeline">
      <strong>Collection timeline</strong>

      {food.collectionHistory.map((event, index) => (
        <p key={`${event.action}-${index}`}>
                    <strong>
            {event.action.replaceAll("_", " ").toUpperCase()}
          </strong>
          {" by "}
          {event.actorRole || "Unknown role"}
          {" — "}
          {new Date(event.at).toLocaleString()}
          {event.quantity != null &&
            ` (${event.quantity} ${food.unit})`}
        </p>
      ))}
    </div>
  )}

          <RetailOffer food={food} />
        </div>
      ))}
    </div>
  </>
)}
      {selectedFood && !confirmFood && (
  <div style={overlayStyle}>
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Food details"
      style={modalStyle}
    >
      <h2>{selectedFood.foodName}</h2>

      <FoodDetails food={selectedFood} />

      <div className="redistribution-modal-footer">
        <button
          type="button"
          disabled={busy}
          onClick={() => setSelectedFood(null)}
        >
          Close
        </button>

        <button
          type="button"
          disabled={busy || !ngoName.trim()}
          onClick={() => {
            setMessage("");
            setConfirmFood(selectedFood);
          }}
        >
          Reserve Food
        </button>
      </div>
    </div>
  </div>
)}

{confirmFood && (
  <div style={overlayStyle}>
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirm reservation"
      style={modalStyle}
    >
      <h2>Confirm Reservation</h2>

      <p>Review the details before reserving this food.</p>

      <FoodDetails food={confirmFood} showContact />

      <p>
        <strong>Reserving NGO:</strong> {ngoName}
      </p>

      {message && (
        <p role="status">{message}</p>
      )}

      <div className="redistribution-modal-footer">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setConfirmFood(null);
            setMessage("");
          }}
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => reserveFood(confirmFood._id)}
        >
          {busy ? "Reserving..." : "Confirm Reservation"}
        </button>
      </div>
    </div>
  </div>
)}
    </section>
  );
}