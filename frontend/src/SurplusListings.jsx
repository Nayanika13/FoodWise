import { useEffect, useState } from "react";
import "./SurplusListings.css";
import "./SurplusListings.css";
import { API_ROOT, backendUrl } from "./api";

const API_URL = `${API_ROOT}/listings`;

function authHeaders() {
  return {
    Authorization: `Bearer ${sessionStorage.getItem("foodwiseToken")}`,
  };
}

const emptyForm = {
  foodName: "",
  quantity: "",
  unit: "kg",
  sourceType: "mess",
  sourceName: "",
  retailOfferType: "",
  originalPrice: "",
  discountedPrice: "",

  expiryAt: "",
  expiryType: "use_by",
  cookedAt: "",
  preparedAt: "",
  manufacturedAt: "",
  pickupDeadlineAt: "",

  foodType: "veg",
  storageRequirement: "",
  packagingCondition: "intact",
  handlingNotes: "",
  providerSafetyDeclaration: false,

  pickupAddress: "",
  contactName: "",
  contactPhone: ""
};
function getInitialForm(role) {
  return {
    ...emptyForm,
    sourceType: role === "Retail" ? "retailer" : "mess",
    retailOfferType: role === "Retail" ? "free" : "",
  };
}

export default function SurplusListings({ role }) {
  const [listings, setListings] = useState([]);
const [form, setForm] = useState(() => getInitialForm(role));
const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedListing, setSelectedListing] = useState(null);
  const [workflowBusy, setWorkflowBusy] = useState(false);

  async function loadListings() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/mine`, {
  headers: authHeaders(),
});

      if (!response.ok) {
        throw new Error("Could not load listings.");
      }
      const data = await response.json();
      setListings(data);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

async function updateCollectionWorkflow(id, action) {
  setWorkflowBusy(true);
  setError("");
  setSuccess("");

  try {
    const response = await fetch(`${API_URL}/${id}/${action}`, {
      method: "PATCH",
      headers: authHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || data.error || "Collection update failed."
      );
    }

       const refreshed = await loadListings();

    if (refreshed) {
      setSuccess(
        action === "provider-ready"
          ? "Food marked as ready for handover."
          : "Food handover confirmed successfully."
      );
    } else {
      setError("Update succeeded, but the listings could not be refreshed. Please reload.");
    }
  } catch (err) {
    setError(err.message);
  } finally {
    setWorkflowBusy(false);
  }
}
  useEffect(() => {
    loadListings();
  }, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

 async function submitListing(event) {
  event.preventDefault();
  setError("");
  setSuccess("");

const now = new Date();

const expiry = new Date(`${form.expiryAt}T23:59:59`);
const pickupDeadline = new Date(form.pickupDeadlineAt);

const foodDate = form.sourceType === "retailer"
  ? form.manufacturedAt
  : form.cookedAt;

const foodDateLabel = form.sourceType === "retailer"
  ? "Manufacture"
  : "Cooking / preparation";

if (!foodDate) {
  setError(`Please enter the ${foodDateLabel.toLowerCase()} date.`);
  return;
}

const foodDateValue = new Date(`${foodDate}T00:00:00`);

if (Number.isNaN(foodDateValue.getTime()) || foodDateValue > now) {
  setError(`${foodDateLabel} date cannot be in the future.`);
  return;
}

if (!form.expiryAt || Number.isNaN(expiry.getTime())) {
  setError("Please enter a valid expiry date.");
  return;
}

if (
  form.expiryType === "use_by" &&
  expiry <= now
) {
  setError("Food past its use-by date cannot be listed.");
  return;
}

if (
  form.expiryType === "use_by" &&
  foodDateValue > expiry
) {
  setError("Food date cannot be after the expiry date.");
  return;
}

if (
  !form.pickupDeadlineAt ||
  Number.isNaN(pickupDeadline.getTime()) ||
  pickupDeadline <= now
) {
  setError("Pickup deadline must be in the future.");
  return;
}

if (
  form.expiryType === "use_by" &&
  pickupDeadline > expiry
) {
  setError("Pickup deadline cannot be later than the use-by date.");
  return;
}

if (form.packagingCondition === "damaged") {
  setError("Food with damaged packaging cannot be listed.");
  return;
}

if (!form.providerSafetyDeclaration) {
  setError("Please confirm the food safety declaration.");
  return;
}
if (form.sourceType === "retailer") {
  if (!form.retailOfferType) {
    setError("Please select a retail offer type.");
    return;
  }

  if (
    form.retailOfferType === "discounted" &&
    Number(form.discountedPrice) >= Number(form.originalPrice)
  ) {
    setError("Discounted price must be lower than the original price.");
    return;
  }
}
 if (photos.length === 0) {
  setError("Please select at least one food photo.");
  return;
}

 const formElement = event.currentTarget;
const formData = new FormData();

Object.entries(form).forEach(([key, value]) => {
  const retailFields = [
    "retailOfferType",
    "originalPrice",
    "discountedPrice"
  ];

  const dateFields = [
    "expiryAt",
    "pickupDeadlineAt",
    "cookedAt",
    "manufacturedAt",
    "preparedAt"
  ];

  if (dateFields.includes(key)) return;

  if (retailFields.includes(key)) {
    if (form.sourceType !== "retailer") return;

    if (
      key !== "retailOfferType" &&
      form.retailOfferType !== "discounted"
    ) return;
  }

  formData.append(key, value);
});

// Send dates in a consistent ISO format
formData.set("expiryAt", expiry.toISOString());
formData.set("pickupDeadlineAt", pickupDeadline.toISOString());

if (form.sourceType === "retailer") {
  formData.set(
    "manufacturedAt",
    new Date(`${form.manufacturedAt}T00:00:00`).toISOString()
  );
} else {
  formData.set(
    "cookedAt",
    new Date(`${form.cookedAt}T00:00:00`).toISOString()
  );
}

photos.forEach((photo) => {
  formData.append("photo", photo);
});
  setSaving(true);

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: authHeaders(),
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not create listing.");
    }

 setForm(getInitialForm(role));
    setPhotos([]);
    formElement.reset();

    setSuccess("Food listing created successfully.");
    await loadListings();
  } catch (err) {
    setError(err.message);
  } finally {
    setSaving(false);
  }
}

  return (
    <section className="listing-module">
      <div className="listing-panel">
        <h2>Add surplus food</h2>

        <form className="listing-form" onSubmit={submitListing}>
          <h3 className="form-section-title">Food information</h3>
          <label>
            Food name
            <input
              name="foodName"
              value={form.foodName}
              onChange={updateField}
              required
            />
          </label>

          <label>
            Quantity
            <input
              type="number"
              name="quantity"
              min="0.01"
              step="any"
              value={form.quantity}
              onChange={updateField}
              required
            />
          </label>

          <label>
            Unit
            <select
              name="unit"
              value={form.unit}
              onChange={updateField}
            >
              <option value="kg">kg</option>
              <option value="meals">Meals</option>
              <option value="packets">Packets</option>
              <option value="litres">Litres</option>
            </select>
          </label>
          <label>
  Food type
  <select
    name="foodType"
    value={form.foodType}
    onChange={updateField}
  >
    <option value="veg">Vegetarian</option>
    <option value="non-veg">Non-vegetarian</option>
    <option value="vegan">Vegan</option>
    <option value="other">Other</option>
  </select>
</label>
<label>
  Storage requirement
  <select
    name="storageRequirement"
    value={form.storageRequirement}
    onChange={updateField}
    required
  >
    <option value="">Select storage requirement</option>
    <option value="ambient">Ambient / room temperature</option>
    <option value="chilled">Chilled / refrigerated</option>
    <option value="frozen">Frozen</option>
  </select>
</label>
<h3 className="form-section-title">Source & pickup information</h3>
        {role === "Retail" ? (
  <label>
    Source type
    <input value="Retailer" readOnly />
  </label>
) : (
  <label>
    Source type
    <select
      name="sourceType"
      value={form.sourceType}
      onChange={updateField}
    >
      <option value="mess">College mess</option>
      <option value="caterer">Caterer</option>
    </select>
  </label>
)}

{form.sourceType === "retailer" && (
  <>
    <label>
      Retail offer
      <select
        name="retailOfferType"
        value={form.retailOfferType}
        onChange={updateField}
        required
      >
        <option value="">Select offer type</option>
        <option value="free">Give for free</option>
        <option value="discounted">Sell at discounted price</option>
      </select>
    </label>

    {form.retailOfferType === "discounted" && (
      <>
        <label>
          Original price (₹)
          <input
            type="number"
            name="originalPrice"
            min="0.01"
            step="0.01"
            value={form.originalPrice}
            onChange={updateField}
            required
          />
        </label>

        <label>
          Discounted price (₹)
          <input
            type="number"
            name="discountedPrice"
            min="0.01"
            step="0.01"
            value={form.discountedPrice}
            onChange={updateField}
            required
          />
        </label>
      </>
    )}
  </>
)}
          <label>
            Source name
            <input
              name="sourceName"
              value={form.sourceName}
              onChange={updateField}
              required
            />
          </label>
         

<label>
  Contact person's name
  <input
    type="text"
    name="contactName"
    value={form.contactName}
    onChange={updateField}
    placeholder="Person responsible for pickup"
    required
  />
</label>

<label>
  Contact phone number
  <input
    type="tel"
    name="contactPhone"
    value={form.contactPhone}
    onChange={updateField}
    placeholder="Enter contact phone number"
    required
  />
</label>
 <label>
  Pickup address
  <textarea
    name="pickupAddress"
    value={form.pickupAddress}
    onChange={updateField}
    placeholder="Enter the complete pickup address"
    required
  />
</label>

<h3 className="form-section-title">Food timing</h3>

{form.sourceType !== "retailer" ? (
  <label>
    Cooking / preparation date
    <input
      type="date"
      name="cookedAt"
      value={form.cookedAt}
      onChange={updateField}
      required
    />
  </label>
) : (
  <label>
    Manufacture date
    <input
      type="date"
      name="manufacturedAt"
      value={form.manufacturedAt}
      onChange={updateField}
      required
    />
  </label>
)}

<label>
  Expiry date
  <input
    type="date"
    name="expiryAt"
    value={form.expiryAt}
    onChange={updateField}
    required
  />
</label>

<label>
  Expiry type
  <select
    name="expiryType"
    value={form.expiryType}
    onChange={updateField}
    required
  >
    <option value="use_by">Use-by date</option>
    <option value="best_before">Best-before date</option>
  </select>
</label>

<label>
  Pickup deadline
  <input
    type="datetime-local"
    name="pickupDeadlineAt"
    value={form.pickupDeadlineAt}
    onChange={updateField}
    required
  />
</label>

<h3 className="form-section-title">Food safety & handling</h3>

<label>
  Packaging condition
  <select
    name="packagingCondition"
    value={form.packagingCondition}
    onChange={updateField}
    required
  >
    <option value="intact">Intact</option>
    <option value="not_applicable">Not applicable</option>
    <option value="damaged">Damaged</option>
  </select>
</label>

<label>
  Handling instructions
  <textarea
    name="handlingNotes"
    value={form.handlingNotes}
    onChange={updateField}
    maxLength={500}
    placeholder="Mention handling instructions, storage precautions or allergen information"
  />
</label>

<label className="safety-declaration">
  <input
    type="checkbox"
    name="providerSafetyDeclaration"
    checked={form.providerSafetyDeclaration}
    onChange={(event) =>
      setForm((previous) => ({
        ...previous,
        providerSafetyDeclaration: event.target.checked
      }))
    }
    required
  />
  I confirm that the food information provided is accurate and that the food has been handled and stored as described.
</label>



<div className="listing-photo-section">
  <h3>Food photos</h3>
  <p>Add photos one at a time (maximum 5).</p>

  <label className="photo-upload-button">
    Upload Photo
    <input
  type="file"
  accept="image/jpeg,image/png,image/webp"
  className="photo-input"
  onChange={(e) => {
    const selectedFile = e.target.files?.[0];

    if (!selectedFile) return;

    if (selectedFile.size > 5 * 1024 * 1024) {
      alert("Each photo must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    if (photos.length >= 5) {
      alert("You can upload a maximum of 5 photos.");
      e.target.value = "";
      return;
    }

    setPhotos((previousPhotos) => [
      ...previousPhotos,
      selectedFile
    ]);

    e.target.value = "";
  }}
/>
  </label>

  <p>{photos.length} of 5 photos added</p>

  {photos.map((photo, index) => (
    <div
      className="selected-photo-name"
      key={`${photo.name}-${index}`}
    >
      <span>{photo.name}</span>
      <button
        type="button"
        onClick={() =>
          setPhotos((previous) =>
            previous.filter((_, i) => i !== index)
          )
        }
      >
        Remove
      </button>
    </div>
  ))}
</div>
          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Create listing"}
          </button>
        </form>

        {success && <p role="status">{success}</p>}
        {error && <p role="alert">{error}</p>}
      </div>

      <h2>My Food Listings</h2>

      <button onClick={loadListings} disabled={loading}>
        Refresh listings
      </button>

      {loading ? (
        <p>Loading listings...</p>
      ) : listings.length === 0 ? (
        <p>No available food listings.</p>
      ) : (
        <div className="cards">
          {listings.map((listing) => (
           <article className="card" key={listing._id}>
  <strong>{listing.foodName}</strong>

  <p>{listing.quantity} {listing.unit}</p>

  <p>
    Source: {listing.sourceName} ({listing.sourceType})
  </p>
  {listing.sourceType === "retailer" && (
  <p className="retail-offer">
    {listing.retailOfferType === "free"
      ? "Free donation"
      : listing.retailOfferType === "discounted"
      ? `Discounted offer: ₹${listing.discountedPrice} (original ₹${listing.originalPrice})`
      : "Retail offer not specified"}
  </p>
)}

  <p>
    Expires: {new Date(listing.expiryAt).toLocaleString()}
  </p>

  <div className="provider-collection-status">
  <strong>Status: {listing.status}</strong>

  {listing.providerReadyAt && (
    <p>
      Ready for handover:{" "}
      {new Date(listing.providerReadyAt).toLocaleString()}
    </p>
  )}

  {listing.handoverAt && (
    <p>
      Handover confirmed:{" "}
      {new Date(listing.handoverAt).toLocaleString()}
    </p>
  )}

  {listing.handoverAt && listing.status === "reserved" && (
    <p role="status">
      Awaiting NGO confirmation of food receipt.
    </p>
  )}

  {listing.status === "collected" && listing.receivedAt && (
    <p role="status">
      NGO confirmed receipt on{" "}
      {new Date(listing.receivedAt).toLocaleString()}.
      Actual quantity: {listing.collectedQuantity} {listing.unit}.
    </p>
  )}
</div>

{listing.status === "reserved" && !listing.providerReadyAt && (
  <button
    type="button"
    disabled={workflowBusy}
    onClick={() =>
      updateCollectionWorkflow(listing._id, "provider-ready")
    }
  >
    {workflowBusy ? "Updating..." : "Mark Ready for Handover"}
  </button>
)}

{listing.status === "reserved" &&
  listing.providerReadyAt &&
  !listing.handoverAt && (
    <button
      type="button"
      disabled={workflowBusy}
      onClick={() =>
        updateCollectionWorkflow(listing._id, "handover")
      }
    >
      {workflowBusy ? "Updating..." : "Confirm Handover"}
    </button>
)}

<button
  type="button"
  onClick={() => setSelectedListing(listing)}
>
  View food details
</button>
</article>
          ))}
        </div>
      )}
      {selectedListing && (
  <div className="listing-modal-overlay">
    <section
      className="listing-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="listing-details-title"
    >
      <h2 id="listing-details-title">
        {selectedListing.foodName}
      </h2>

      {selectedListing.photoUrl && (
        <img
          src={backendUrl(selectedListing.photoUrl)}
          alt={`Food listing: ${selectedListing.foodName}`}
          className="listing-detail-photo"
        />
      )}

      <p>Quantity: {selectedListing.quantity} {selectedListing.unit}</p>

<p>Food type: {selectedListing.foodType || "Not provided"}</p>

<p>
  Storage requirement:{" "}
  {selectedListing.storageRequirement || "Not specified"}
</p>

<p>
  Expiry type:{" "}
  {selectedListing.expiryType === "best_before"
    ? "Best before"
    : "Use by"}
</p>

<p>
  Packaging condition:{" "}
  {selectedListing.packagingCondition || "Not provided"}
</p>

<p>
  Handling instructions:{" "}
  {selectedListing.handlingNotes || "No additional instructions"}
</p>

<p>
  Provider safety declaration:{" "}
  {selectedListing.providerSafetyDeclaration
    ? "Confirmed"
    : "Not confirmed"}
</p>

<p>
  Pickup deadline:{" "}
  {selectedListing.pickupDeadlineAt
    ? new Date(selectedListing.pickupDeadlineAt).toLocaleString()
    : "Not provided"}
</p>
      <p>Source: {selectedListing.sourceName}</p>
      <p>Source type: {selectedListing.sourceType}</p>
      {selectedListing.sourceType === "retailer" && (
  <p>
    {selectedListing.retailOfferType === "free"
      ? "Offer: Free donation"
      : selectedListing.retailOfferType === "discounted"
      ? `Offer: ₹${selectedListing.discountedPrice} (original ₹${selectedListing.originalPrice})`
      : "Offer: Not specified"}
  </p>
)}
      <p>Pickup address: {selectedListing.pickupAddress || "Not provided"}</p>
      <p>Contact: {selectedListing.contactName || "Not provided"}</p>
      <p>Phone: {selectedListing.contactPhone || "Not provided"}</p>
      <p>
        Expires: {new Date(selectedListing.expiryAt).toLocaleString()}
      </p>
      <p>Status: {selectedListing.status}</p>

      <div className="listing-modal-footer">
        <button
          type="button"
          className="listing-close-bottom"
          onClick={() => setSelectedListing(null)}
        >
          Close
        </button>
      </div>
    </section>
  </div>
)}
    </section>
  );
}