import { useState } from "react";
import "./MealPlanner.css";
import { API_ROOT } from "./api";
const API = `${API_ROOT}/forecasting/predict`;

export default function MealPlanner() {
  const [mealType, setMealType] = useState("Lunch");
  const [unit, setUnit] = useState("meals");
  const [headcount, setHeadcount] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handlePredict(event) {
    event.preventDefault();
    setResult(null);
    setError("");

    const people = Number(headcount);

    if (!Number.isInteger(people) || people < 1) {
      setError("Enter a valid number of people.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("foodwiseToken")}`
        },
        body: JSON.stringify({
          mealType,
          unit,
          headcount: people
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Prediction failed");
      }

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="meal-planner">
      <h2>Future Meal Planner</h2>
      <p>
        Estimate food requirements using historical consumption
        for the selected meal and unit.
      </p>

      <form onSubmit={handlePredict}>
        <label>
          Meal time
          <select
            value={mealType}
            onChange={(e) => {
              setMealType(e.target.value);
              setResult(null);
            }}
          >
            <option value="Breakfast">Breakfast</option>
            <option value="Lunch">Lunch</option>
            <option value="Dinner">Dinner</option>
            <option value="Other">Snacks / Other</option>
          </select>
        </label>

        <label>
          Quantity unit
          <select
            value={unit}
            onChange={(e) => {
              setUnit(e.target.value);
              setResult(null);
            }}
          >
            <option value="meals">Meals</option>
            <option value="kg">Kilograms</option>
            <option value="litres">Litres</option>
          </select>
        </label>

        <label>
          Expected people
          <input
            type="number"
            min="1"
            step="1"
            value={headcount}
            onChange={(e) => {
              setHeadcount(e.target.value);
              setResult(null);
            }}
            required
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? "Calculating..." : "Predict Preparation"}
        </button>
      </form>

      {error && <p className="planner-error">{error}</p>}

      {result && !result.available && (
        <p>{result.message}</p>
      )}

      {result?.available && (
        <div className="planner-results">
          <h3>Prediction for {result.headcount} people</h3>

          <p>
            Predicted demand:{" "}
            <strong>
              {result.predictedDemand} {result.unit}
            </strong>
          </p>

          <p>
            Suggested preparation:{" "}
            <strong>
              {result.suggestedPreparation} {result.unit}
            </strong>
          </p>

          <p>
            Expected surplus:{" "}
            <strong>
              {result.expectedSurplus} {result.unit}
            </strong>
          </p>

          <small>
            Based on {result.recordsUsed} matching historical records.
            Method: historical per-capita estimation.
          </small>
        </div>
      )}
    </section>
  );
}