import { useEffect, useState } from "react";
import "./RetailExpiryTracking.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/listings/mine`;

function daysLeft(expiryAt) {
  if (!expiryAt) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(expiryAt);
  expiry.setHours(0, 0, 0, 0);

  return Math.round((expiry - today) / 86400000);
}

function expiryLabel(expiryAt) {
  const days = daysLeft(expiryAt);

  if (days === null) return "No expiry date";
  if (days < 0) return `Expired ${Math.abs(days)} day(s) ago`;
  if (days === 0) return "Expires today";

  return `Expiry in ${days} day(s)`;
}

export default function RetailExpiryTracking() {
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProducts() {
      try {
        const res = await fetch(API, {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem("foodwiseToken")}`
          }
        });

        if (!res.ok) throw new Error("Could not load products");

        const data = await res.json();

        setProducts(
          data.filter(item => item.sourceType === "retailer")
        );
      } catch (err) {
        setError(err.message);
      }
    }

    loadProducts();
  }, []);

  const groups = [
    {
      title: "Fresh Products",
      type: "fresh",
      items: products.filter(p => daysLeft(p.expiryAt) > 3)
    },
    {
      title: "Near-Expiry Products",
      type: "near",
      items: products.filter(p => {
        const d = daysLeft(p.expiryAt);
        return d !== null && d >= 0 && d <= 3;
      })
    },
    {
      title: "Expired Products",
      type: "expired",
      items: products.filter(p => {
        const d = daysLeft(p.expiryAt);
        return d !== null && d < 0;
      })
    }
  ];

  return (
    <div className="expiry-page">
      <h1>Expiry Tracking</h1>
      <p>Monitor your retail products by expiry date.</p>

      {error && <p>{error}</p>}

      {groups.map(group => (
        <section
          key={group.type}
          className={`expiry-section ${group.type}`}
        >
          <h2 className="expiry-heading">
            {group.title} ({group.items.length})
          </h2>

          {group.items.length === 0 ? (
            <p>No products in this category.</p>
          ) : (
            <div className="expiry-grid">
              {group.items.map(item => (
                <button
  type="button"
  key={item._id}
  className="expiry-card"
  onClick={() => setSelected(item)}
>
  <strong>{item.foodName}</strong>
  <span>{item.quantity} {item.unit}</span>

  <span className="expiry-countdown">
    {expiryLabel(item.expiryAt)}
  </span>

  <span className="expiry-view-btn">
    View Product
  </span>
</button>
              ))}
            </div>
          )}
        </section>
      ))}

    
        {selected && (
  <div
    className="expiry-overlay"
    onClick={() => setSelected(null)}
  >
    <div
      className="expiry-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Product details"
      onClick={e => e.stopPropagation()}
    >
      <div className="expiry-modal-header">
        <div>
          <small>FOODWISE · PRODUCT DETAILS</small>
          <h2>{selected.foodName}</h2>
          <span>{expiryLabel(selected.expiryAt)}</span>
        </div>

        <button
          className="expiry-close"
          onClick={() => setSelected(null)}
          aria-label="Close product details"
        >
          ×
        </button>
      </div>

      <div className="expiry-modal-body">
        {(
          selected.photoUrls?.length
            ? selected.photoUrls
            : selected.photoUrl
              ? [selected.photoUrl]
              : []
        ).length > 0 && (
          <img
            className="expiry-product-image"
            src={
              selected.photoUrls?.[0] || selected.photoUrl
            }
            alt={selected.foodName}
          />
        )}

        <div className="expiry-details">
          {[
            ["Quantity", `${selected.quantity} ${selected.unit}`],
            ["Food type", selected.foodType],
            ["Source", selected.sourceName],
            ["Source type", selected.sourceType],
            ["Manufacture date", selected.cookedAt
              ? new Date(selected.cookedAt).toLocaleDateString()
              : null],
            ["Expiry date", selected.expiryAt
              ? new Date(selected.expiryAt).toLocaleDateString()
              : null],
            ["Listing status", selected.status],
            ["Offer type", selected.retailOfferType],
            ["Original price", selected.originalPrice != null
              ? `Rs. ${selected.originalPrice}` : null],
            ["Discounted price", selected.discountedPrice != null
              ? `Rs. ${selected.discountedPrice}` : null],
            ["Pickup address", selected.pickupAddress],
            ["Contact person", selected.contactName],
            ["Contact phone", selected.contactPhone]
          ].map(([label, value]) => (
            <div className="expiry-detail" key={label}>
              <small>{label}</small>
              <strong>{value || "Not specified"}</strong>
            </div>
          ))}
        </div>

        <button
          className="expiry-done"
          onClick={() => setSelected(null)}
        >
          Close Details
        </button>
      </div>
    </div>
  </div>
)}
      
    </div>
  );
}