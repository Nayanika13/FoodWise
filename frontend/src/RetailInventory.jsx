import { useEffect, useState } from "react";

export default function RetailInventory({ expiryOnly = false }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadInventory() {
      try {
        const token = sessionStorage.getItem("foodwiseToken");

        if (!token) {
          throw new Error("Please log in again.");
        }

        const response = await fetch(
          "http://localhost:5000/api/listings/mine",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load inventory");
        }

        if (!Array.isArray(data)) {
          throw new Error("Unexpected inventory response");
        }

        setItems(
          data
            .filter((item) => item.sourceType === "retailer")
            .sort(
              (a, b) => new Date(a.expiryAt) - new Date(b.expiryAt)
            )
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadInventory();
  }, []);

  const visibleItems = expiryOnly
    ? items.filter((item) => {
        const days =
          (new Date(item.expiryAt) - new Date()) /
          (1000 * 60 * 60 * 24);

        return days >= 0 && days <= 3;
      })
    : items;

  return (
    <section className="preview-panel">
      <h2>
        {expiryOnly ? "Expiring within 3 days" : "Retail inventory"}
      </h2>

      {loading && <p>Loading inventory...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && visibleItems.length === 0 && (
        <p>No matching retail listings found.</p>
      )}

      {!loading && !error && visibleItems.map((item) => (
        <div key={item._id} className="inventory-row">
          <strong>{item.foodName}</strong>
          <p>
            {item.quantity} {item.unit} · {item.sourceName}
          </p>
          <p>
            Expiry: {new Date(item.expiryAt).toLocaleDateString()}
          </p>
          <p>Status: {item.status}</p>
        </div>
      ))}
    </section>
  );
}