import { useEffect, useState } from "react";
import "./MealRecords.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/meal-records`;

const initialForm = {
  mealDate: "",
  mealType: "Lunch",
  headcount: "",
  preparedQuantity: "",
  consumedQuantity: "",
  unit: "kg",
};

export default function MealRecords() {
  const [form, setForm] = useState(initialForm);
  const [records, setRecords] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const headers = {
    "Content-Type": "application/json",
  Authorization: `Bearer ${sessionStorage.getItem("foodwiseToken")}`,
  };

  async function loadRecords() {
    try {
      setLoading(true);
      const res = await fetch(API, { headers });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Unable to load records");
      setRecords(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRecords();
  }, []);

  function update(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError("");

    if (
      Number(form.consumedQuantity) > Number(form.preparedQuantity)
    ) {
      setError("Consumed quantity cannot exceed prepared quantity.");
      return;
    }

    try {
      setSaving(true);

      const res = await fetch(API, {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...form,
          headcount: Number(form.headcount),
          preparedQuantity: Number(form.preparedQuantity),
          consumedQuantity: Number(form.consumedQuantity),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Unable to save record");

      setRecords((prev) => [data, ...prev]);
      setForm(initialForm);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const remaining =
    form.preparedQuantity !== "" && form.consumedQuantity !== ""
      ? Math.max(
          0,
          Number(form.preparedQuantity) - Number(form.consumedQuantity)
        )
      : 0;

  return (
    <section className="meal-page">
      <header className="meal-hero">
        <span>FOODWISE / PROVIDER WORKSPACE</span>
        <h1>Meal Records</h1>
        <p>Track preparation, consumption and daily surplus.</p>
      </header>

      {error && <p className="meal-error" role="alert">{error}</p>}

      <div className="meal-panel">
        <h2>Add meal record</h2>

        <form className="meal-form" onSubmit={submit}>
          <label>
            Meal date
            <input
              type="date"
              name="mealDate"
              value={form.mealDate}
              onChange={update}
              required
            />
          </label>

          <label>
            Meal type
            <select name="mealType" value={form.mealType} onChange={update}>
              {["Breakfast", "Lunch", "Dinner", "Other"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>

          <label>
            Headcount
            <input
              type="number"
              name="headcount"
              min="1"
              step="1"
              value={form.headcount}
              onChange={update}
              required
            />
          </label>

          <label>
            Unit
            <select name="unit" value={form.unit} onChange={update}>
              {["kg", "meals", "litres"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>

          <label>
            Prepared quantity
            <input
              type="number"
              name="preparedQuantity"
              min="0.01"
              step="0.01"
              value={form.preparedQuantity}
              onChange={update}
              required
            />
          </label>

          <label>
            Consumed quantity
            <input
              type="number"
              name="consumedQuantity"
              min="0"
              step="0.01"
              value={form.consumedQuantity}
              onChange={update}
              required
            />
          </label>

          <div className="meal-preview">
            Estimated remaining: <strong>{remaining.toFixed(2)} {form.unit}</strong>
          </div>

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save meal record"}
          </button>
        </form>
      </div>

      <div className="meal-panel">
        <h2>Previous records</h2>

        {loading ? (
          <p>Loading records...</p>
        ) : records.length === 0 ? (
          <p>No meal records yet. Add your first record above.</p>
        ) : (
          <div className="meal-records">
            {records.map((record) => (
              <article className="meal-record" key={record._id}>
                <div>
                  <strong>{record.mealType}</strong>
                  <p>{new Date(record.mealDate).toLocaleDateString()}</p>
                  <p>{record.headcount} people</p>
                </div>
                <div>
                  <p>Prepared: {record.preparedQuantity} {record.unit}</p>
                  <p>Consumed: {record.consumedQuantity} {record.unit}</p>
                  <strong>Remaining: {record.remainingQuantity} {record.unit}</strong>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}