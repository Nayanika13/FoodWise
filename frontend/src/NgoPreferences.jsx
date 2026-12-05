import { useEffect, useState } from "react";
import "./NgoPreferences.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/ngo-preferences`;

const initial = {
  acceptedFoodTypes: [],
  requiredQuantity: "",
  preferredUnit: "kg",
  serviceArea: "",
  storageCapabilities: ["ambient"],
  pricePreference: "both"
};
function PreferenceChoices({
  label,
  options,
  selected = [],
  onChange
}) {
  return (
    <div className="pref-row">
      <span className="pref-choice-label">{label}</span>

      <div className="pref-choices" role="group" aria-label={label}>
        {options.map(({ value, label: optionLabel }) => (
          <label className="pref-chip" key={value}>
            <input
              type="checkbox"
              checked={selected.includes(value)}
              onChange={(e) => {
                const next = e.target.checked
                  ? [...selected, value]
                  : selected.filter((item) => item !== value);

                onChange(next);
              }}
            />
            <span>{optionLabel}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
export default function NgoPreferences({ onSaved }) {
  const [prefs, setPrefs] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${sessionStorage.getItem("foodwiseToken")}`
  };

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(API, { headers });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load preferences");

        setPrefs({
          ...initial,
          ...data,
          requiredQuantity: data.requiredQuantity ?? ""
        });
      } catch (error) {
        setMessage(error.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function update(field, value) {
    setPrefs(prev => ({ ...prev, [field]: value }));
    setMessage("");
  }

  async function save(e) {
    e.preventDefault();
    if (!prefs.storageCapabilities?.length) {
  setMessage("Select at least one storage capability.");
  return;
}
    setSaving(true);
    setMessage("");

    try {
      const res = await fetch(API, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          ...prefs,
          requiredQuantity: prefs.requiredQuantity === ""
            ? undefined
            : Number(prefs.requiredQuantity)
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
   setMessage("Preferences saved successfully.");
onSaved?.();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Loading preferences...</p>;

  return (
    <form className="ngo-pref" onSubmit={save}>
      <header className="pref-header">
        <h2>Matching preferences</h2>
        <p>Define your NGO's requirements for better food matches.</p>
      </header>

      <section>
        <h3>01 · Food requirements</h3>

      <PreferenceChoices
  label="Accepted food types"
  options={[
    { value: "veg", label: "Vegetarian" },
    { value: "non-veg", label: "Non-vegetarian" },
    { value: "vegan", label: "Vegan" },
    { value: "other", label: "Other" }
  ]}
  selected={prefs.acceptedFoodTypes || []}
  onChange={(value) => update("acceptedFoodTypes", value)}
/>

        <div className="pref-row">
          <label htmlFor="quantity">Required quantity</label>
          <div className="pref-quantity">
            <input
              id="quantity"
              type="number"
              min="0.01"
              step="any"
              placeholder="Enter quantity"
              value={prefs.requiredQuantity}
              onChange={e => update("requiredQuantity", e.target.value)}
            />
            <select
              aria-label="Quantity unit"
              value={prefs.preferredUnit}
              onChange={e => update("preferredUnit", e.target.value)}
            >
              <option value="kg">kg</option>
              <option value="meals">Meals</option>
              <option value="packets">Packets</option>
              <option value="litres">Litres</option>
            </select>
          </div>
        </div>

        <div className="pref-row">
          <label htmlFor="area">Service area</label>
          <input
            id="area"
            placeholder="Enter preferred pickup area"
            value={prefs.serviceArea || ""}
            onChange={e => update("serviceArea", e.target.value)}
          />
        </div>
      </section>

      <section>
        <h3>02 · Offer preference</h3>

        <div className="pref-row">
          <label htmlFor="offer">Offer type</label>
          <select
            id="offer"
            value={prefs.pricePreference}
            onChange={e => update("pricePreference", e.target.value)}
          >
            <option value="both">Free or discounted</option>
            <option value="free">Free only</option>
            <option value="discounted">Discounted only</option>
          </select>
        </div>

        <PreferenceChoices
  label="Storage capabilities"
  options={[
    { value: "ambient", label: "Ambient" },
    { value: "chilled", label: "Chilled" },
    { value: "frozen", label: "Frozen" }
  ]}
  selected={prefs.storageCapabilities || []}
  onChange={(value) => update("storageCapabilities", value)}
/>
      </section>

      <footer className="pref-footer">
        <span role="status">{message}</span>
        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save preferences"}
        </button>
      </footer>
    </form>
  );
}