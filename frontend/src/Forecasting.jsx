import { API_ROOT } from "./api";
import ForecastHistory from "./ForecastHistory";
import MealPlanner from "./MealPlanner";
import { useEffect, useState } from "react";
import { ChartNoAxesCombined, RefreshCw } from "lucide-react";
import "./Forecasting.css";

export default function Forecasting() {
  const [forecasts, setForecasts] = useState([]);
  const [method, setMethod] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadForecasts() {
    setLoading(true);
    setError("");

    try {
      const token = sessionStorage.getItem("foodwiseToken");

      const response = await fetch(
    `${API_ROOT}/forecasting`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load forecasts");
      }

      setForecasts(data.forecasts || []);
      setMethod(data.method || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadForecasts();
  }, []);

  return (
    <section className="fw-forecast">
      <div className="fw-forecast-hero">
        <div>
          <span className="fw-forecast-kicker">
            FOODWISE • DEMAND INTELLIGENCE
          </span>
          <h2>Demand Forecasting</h2>
          <p>
            Plan future meals using your historical consumption
            and surplus records.
          </p>
        </div>
        <ChartNoAxesCombined size={36} />
      </div>
    <MealPlanner />
      <div className="fw-forecast-toolbar">
        <div>
          <h3>Forecast overview</h3>
         <p>
  {method === "historical_average"
    ? "Forecast method: Historical average"
    : "Forecast method: Not available"}
</p>
        </div>
        <button
          className="fw-forecast-refresh"
          onClick={loadForecasts}
          disabled={loading}
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {loading && <p>Loading forecasts...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && forecasts.length === 0 && (
        <div className="fw-forecast-empty">
          No meal records found. Add a record in Meal Records
          to generate your first forecast.
        </div>
      )}

      {!loading && !error && (
        <div className="fw-forecast-grid">
          {forecasts.map((item) => (
            <article
              className="fw-forecast-card"
              key={`${item.mealType}-${item.unit}`}
            >
              <span className="fw-forecast-tag">
                {item.records} record(s)
              </span>
              <h3>{item.mealType}</h3>

              <div className="fw-forecast-metric">
                <span>Predicted demand</span>
                <strong>
                  {item.predictedDemand} {item.unit}
                </strong>
              </div>

              <div className="fw-forecast-metric">
                <span>Suggested preparation</span>
                <strong>
                  {item.suggestedPreparation} {item.unit}
                </strong>
              </div>

              <div className="fw-forecast-metric">
                <span>Expected surplus</span>
                <strong>
                  {item.expectedSurplus} {item.unit}
                </strong>
              </div>
              <div className="fw-forecast-comparison">
  <h4>Quantity comparison</h4>

  {[
    ["Predicted demand", item.predictedDemand, "demand"],
    ["Suggested preparation", item.suggestedPreparation, "preparation"],
    ["Expected surplus", item.expectedSurplus, "surplus"],
  ].map(([label, value, type]) => {
    const max = Math.max(
      item.predictedDemand,
      item.suggestedPreparation,
      item.expectedSurplus,
      1
    );

    return (
      <div className="fw-chart-row" key={type}>
        <div className="fw-chart-label">
          <span>{label}</span>
          <strong>{value} {item.unit}</strong>
        </div>

        <div className="fw-chart-track">
          <div
            className={`fw-chart-bar ${type}`}
            style={{ width: `${(value / max) * 100}%` }}
          />
        </div>
      </div>
    );
  })}
</div>
            </article>
          ))}
        </div>
      )}
       <ForecastHistory />
    </section>
  );
}