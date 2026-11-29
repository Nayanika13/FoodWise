import { useEffect, useState } from "react";
import { ChartNoAxesCombined, RefreshCw } from "lucide-react";
import "./Forecasting.css";

export default function Forecasting() {
  const [forecasts, setForecasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadForecasts() {
    setLoading(true);
    setError("");

    try {
      const token = sessionStorage.getItem("foodwiseToken");

      const response = await fetch(
        "http://localhost:5000/api/forecasting",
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

      <div className="fw-forecast-toolbar">
        <div>
          <h3>Forecast overview</h3>
          <p>Historical-average estimates by meal and unit</p>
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
            </article>
          ))}
        </div>
      )}
    </section>
  );
}