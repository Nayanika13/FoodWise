import { useEffect, useState } from "react";
import "./RetailInventory.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/retail-inventory`;
function formatDate(value) {
  if (!value) return "â€”";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "â€”";

  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const year = date.getUTCFullYear();

  return `${day}-${month}-${year}`;
}
function getDaysUntilExpiry(expiryDate) {
  if (!expiryDate) return null;

  const today = new Date();
  const expiry = new Date(expiryDate);

  if (Number.isNaN(expiry.getTime())) return null;

  const todayUTC = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const expiryUTC = Date.UTC(
    expiry.getUTCFullYear(),
    expiry.getUTCMonth(),
    expiry.getUTCDate()
  );

  return Math.round((expiryUTC - todayUTC) / 86400000);
}

function getExpiryStatus(expiryDate) {
  const days = getDaysUntilExpiry(expiryDate);

  if (days === null) return "unknown";
  if (days < 0) return "expired";
  if (days <= 3) return "near-expiry";
  return "eligible";
}

function getExpiryMessage(expiryDate) {
  const days = getDaysUntilExpiry(expiryDate);

  if (days === null) return "Expiry date unavailable";
  if (days < 0) {
    const elapsed = Math.abs(days);
    return `Expired ${elapsed} day${elapsed === 1 ? "" : "s"} ago`;
  }
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";

  return `Expires in ${days} days`;
}

const initialForm = {
  productName: "",
  category: "",
  quantity: "",
  unit: "kg",
  manufactureDate: "",
  expiryDate: "",
  expiryType: "use_by",
  pickupDeadlineAt: "",
  packagingCondition: "intact",
  handlingNotes: "",
  providerSafetyDeclaration: false,
  originalPrice: "",
  discountedPrice: "",
  storageRequirement: "ambient",
storageInfo: "",
};

export default function RetailInventory({ expiryOnly = false }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [offerType, setOfferType] = useState("free");
const [publishing, setPublishing] = useState(false);

  async function apiRequest(url, options = {}) {
    const token = sessionStorage.getItem("foodwiseToken");

    if (!token) throw new Error("Please log in again.");

    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || "Request failed");
    }

    return data;
  }

  async function loadInventory() {
    setLoading(true);

    try {
      const data = await apiRequest(API);
      setItems(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInventory();
  }, []);

function handleChange(event) {
  const { name, value, type, checked } = event.target;

  setForm((previous) => ({
    ...previous,
    [name]: type === "checkbox" ? checked : value,
  }));
}

  function resetForm() {
    setForm(initialForm);
    setEditingId(null);
  }


function editItem(item) {
  setEditingId(item._id);

  setForm({
    productName: item.productName || "",
    category: item.category || "",
    quantity: String(item.quantity ?? ""),
    unit: item.unit || "kg",

    manufactureDate: item.manufactureDate
      ? item.manufactureDate.slice(0, 10)
      : "",

    expiryDate: item.expiryDate
      ? item.expiryDate.slice(0, 10)
      : "",

    expiryType: item.expiryType || "use_by",

    pickupDeadlineAt: item.pickupDeadlineAt
      ? item.pickupDeadlineAt.slice(0, 16)
      : "",

    packagingCondition: item.packagingCondition || "intact",
    handlingNotes: item.handlingNotes || "",
    providerSafetyDeclaration:
      item.providerSafetyDeclaration === true,

    originalPrice: String(item.originalPrice ?? ""),

    discountedPrice:
      item.discountedPrice == null
        ? ""
        : String(item.discountedPrice),

    storageRequirement: item.storageRequirement || "ambient",
storageInfo: item.storageInfo || "",
  });

  setError("");
  setSuccess("");
}


  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (form.expiryDate < form.manufactureDate) {
      setError("Expiry date cannot be before manufacture date.");
      return;
    }

    if (
      form.discountedPrice !== "" &&
      Number(form.discountedPrice) >= Number(form.originalPrice)
    ) {
      setError("Discounted price must be lower than original price.");
      return;
    }

    const payload = {
      ...form,
      quantity: Number(form.quantity),
      originalPrice: Number(form.originalPrice),
    };

    if (form.discountedPrice === "") {
      delete payload.discountedPrice;
    } else {
      payload.discountedPrice = Number(form.discountedPrice);
    }

    setSaving(true);

    try {
      await apiRequest(
        editingId ? `${API}/${editingId}` : API,
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        }
      );

      setSuccess(
        editingId
          ? "Inventory item updated."
          : "Inventory item added."
      );

      resetForm();
      await loadInventory();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }
async function publishItem() {
  if (!selectedItem) return;

  setError("");
  setSuccess("");
  setPublishing(true);

  try {
    await apiRequest(`${API}/${selectedItem._id}/publish`, {
      method: "POST",
      body: JSON.stringify({
        offerType,
        foodType: "other",
      }),
    });

    setSuccess("Product published to the marketplace.");
    setSelectedItem(null);
    setOfferType("free");
    await loadInventory();
  } catch (err) {
    setError(err.message);
    setSelectedItem(null);
  } finally {
    setPublishing(false);
  }
}
  const today = new Date().toISOString().slice(0, 10);

const visibleItems = [...items].sort(
  (a, b) => new Date(a.expiryDate) - new Date(b.expiryDate)
);

const eligibleItems = visibleItems.filter(
  (item) => getExpiryStatus(item.expiryDate) === "eligible"
);

const nearExpiryItems = visibleItems.filter(
  (item) => getExpiryStatus(item.expiryDate) === "near-expiry"
);

const expiredItems = visibleItems.filter(
  (item) => getExpiryStatus(item.expiryDate) === "expired"
);

  return (
    <section className="retail-inventory">
    <h2>
  {expiryOnly ? "Expiry Tracking" : "Retail Inventory"}
</h2>

      {!expiryOnly && (
        <form className="inventory-form" onSubmit={handleSubmit}>
          <h3>{editingId ? "Edit product" : "Add product"}</h3>

          <label>
            Product name
            <input
              name="productName"
              value={form.productName}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Category
            <input
              name="category"
              value={form.category}
              onChange={handleChange}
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
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Unit
            <select
              name="unit"
              value={form.unit}
              onChange={handleChange}
            >
              <option value="kg">kg</option>
              <option value="meals">meals</option>
              <option value="packets">packets</option>
              <option value="litres">litres</option>
            </select>
          </label>

          <label>
            Manufacture date
            <input
              type="date"
              name="manufactureDate"
              value={form.manufactureDate}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Expiry date
            <input
              type="date"
              name="expiryDate"
              min={form.manufactureDate}
              value={form.expiryDate}
              onChange={handleChange}
              required
            />
          </label>


<label>
  Expiry type
  <select
    name="expiryType"
    value={form.expiryType}
    onChange={handleChange}
    required
  >
    <option value="use_by">Use by (safety deadline)</option>
    <option value="best_before">Best before (quality date)</option>
  </select>
</label>

<label>
  Pickup deadline
  <input
    type="datetime-local"
    name="pickupDeadlineAt"
    value={form.pickupDeadlineAt}
    onChange={handleChange}
    required
  />
</label>

          <label>
            Original price (â‚¹)
            <input
              type="number"
              name="originalPrice"
              min="0"
              step="0.01"
              value={form.originalPrice}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Discounted price (â‚¹, optional)
            <input
              type="number"
              name="discountedPrice"
              min="0"
              step="0.01"
              value={form.discountedPrice}
              onChange={handleChange}
            />
          </label>


<label>
  Storage requirement
  <select
    name="storageRequirement"
    value={form.storageRequirement}
    onChange={handleChange}
    required
  >
    <option value="ambient">Ambient (room temperature)</option>
    <option value="chilled">Chilled (refrigerated)</option>
    <option value="frozen">Frozen (freezer storage)</option>
  </select>
</label>


          <label className="full-width">
            Storage information
            <input
              name="storageInfo"
              value={form.storageInfo}
              onChange={handleChange}
              required
            />
          </label>



<label>
  Packaging condition
  <select
    name="packagingCondition"
    value={form.packagingCondition}
    onChange={handleChange}
    required
  >
    <option value="intact">Intact</option>
    <option value="damaged">Damaged</option>
    <option value="not_applicable">Not applicable</option>
  </select>
</label>

<label className="full-width">
  Handling notes
  <textarea
    name="handlingNotes"
    value={form.handlingNotes}
    onChange={handleChange}
    maxLength={500}
    rows={3}
    placeholder="Add handling instructions, allergen information, or special precautions..."
  />
</label>


<label className="full-width safety-declaration">
  <input
    type="checkbox"
    name="providerSafetyDeclaration"
    checked={form.providerSafetyDeclaration}
    onChange={handleChange}
  />
  I confirm that the food information provided is accurate
  and that the food has been handled according to the
  stated storage and handling requirements.
</label>


          <div className="full-width inventory-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId
                ? "Update product"
                : "Add product"}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}
      {loading && <p>Loading inventory...</p>}

      {!loading && visibleItems.length === 0 && (
        <p>No matching inventory products.</p>
      )}

     {!loading && (
  <>
    {[
      {
        title: "Eligible products",
        status: "eligible",
        products: eligibleItems,
      },
      {
        title: "Near-expiry products",
        status: "near-expiry",
        products: nearExpiryItems,
      },
      {
        title: "Expired products",
        status: "expired",
        products: expiredItems,
      },
    ].map((group) => (
      <section
        key={group.status}
        className="expiry-section"
      >
        <h3>
          {group.title} ({group.products.length})
        </h3>

        {group.products.length === 0 ? (
          <p>No products in this section.</p>
        ) : (
          <div className="inventory-list">
            {group.products.map((item) => (
              <article
                key={item._id}
                className="inventory-card"
              >
                <button
                  type="button"
                  className="inventory-detail-button"
                  onClick={() => setSelectedItem(item)}
                >
                  <strong>{item.productName}</strong>
                  <span>
                    {item.quantity} {item.unit}
                  </span>
                  <span>
                    Expiry: {formatDate(item.expiryDate)}
                  </span>
                  <span
  className={`expiry-badge ${group.status}`}
>
  {getExpiryMessage(item.expiryDate)}
</span>

<small>View product details â†’</small>
                </button>

                {!expiryOnly && !item.listingId && (
                  <button onClick={() => editItem(item)}>
                    Edit product
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    ))}
  </>
)}
{selectedItem && (
  <div className="inventory-modal-backdrop">
    <section
      className="inventory-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Product details"
    >
      <h2>{selectedItem.productName}</h2>

      <p>Category: {selectedItem.category}</p>
      <p>
        Quantity: {selectedItem.quantity} {selectedItem.unit}
      </p>
      <p>
        Manufacture date: {formatDate(selectedItem.manufactureDate)}
      </p>
      <p>
        Expiry date: {formatDate(selectedItem.expiryDate)}
      </p>
      <p>Original price: â‚¹{selectedItem.originalPrice}</p>
      <p>
        Discounted price:{" "}
        {selectedItem.discountedPrice == null
          ? "Not set"
          : `â‚¹${selectedItem.discountedPrice}`}
      </p>
      <p>Storage: {selectedItem.storageInfo}</p>

      <span
  className={`expiry-badge ${getExpiryStatus(
    selectedItem.expiryDate
  )}`}
>
  {getExpiryMessage(selectedItem.expiryDate)}
</span>

{!expiryOnly &&
  !selectedItem.listingId &&
  getExpiryStatus(selectedItem.expiryDate) !== "expired" && (
    <div className="inventory-publish-controls">
      <h3>Publish to marketplace</h3>

      <label>
        Offer type
        <select
          value={offerType}
          onChange={(e) => setOfferType(e.target.value)}
        >
          <option value="free">Free</option>
          <option value="discounted">Discounted</option>
        </select>
      </label>

      <button
        type="button"
        onClick={publishItem}
        disabled={
          publishing ||
          (offerType === "discounted" &&
            (!selectedItem.discountedPrice ||
              selectedItem.discountedPrice >= selectedItem.originalPrice))
        }
      >
        {publishing ? "Publishing..." : "Publish product"}
      </button>
    </div>
  )}

{selectedItem.listingId && (
  <p>Published to marketplace</p>
)}
      <div className="inventory-modal-footer">
  <button
    type="button"
    onClick={() => setSelectedItem(null)}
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
