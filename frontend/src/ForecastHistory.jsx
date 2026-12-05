import { useEffect, useState } from "react";
import "./ForecastHistory.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/forecasting/history`;

const metrics = [
  { key: "headcount", label: "People", color: "#2563eb" },
  { key: "prepared", label: "Prepared", color: "#15803d" },
  { key: "consumed", label: "Consumed", color: "#0d9488" },
  { key: "surplus", label: "Surplus", color: "#d97706" }
];

function lastTenDays() {
  return Array.from({ length: 10 }, (_, i) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - 9 + i);
    return date.toISOString().slice(0, 10);
  });
}

export default function ForecastHistory() {
  const [history, setHistory] = useState([]);
  const [unit, setUnit] = useState("meals");
  const [mealFilter, setMealFilter] = useState("All");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHistory() {
      try {
        const token = sessionStorage.getItem("foodwiseToken");

        const response = await fetch(API, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load history");
        }

        setHistory(data.history || []);
      } catch (err) {
        setError(err.message);
      }
    }

    loadHistory();
  }, []);

  const days = lastTenDays();

  const points = days.map((date) => {
   const records = history.filter(
  (record) =>
    record.date === date &&
    record.unit === unit &&
    (mealFilter === "All" || record.mealType === mealFilter)
);

    if (!records.length) return null;

    return records.reduce(
      (total, record) => ({
        headcount: total.headcount + record.headcount,
        prepared: total.prepared + record.prepared,
        consumed: total.consumed + record.consumed,
        surplus: total.surplus + record.surplus
      }),
      { headcount: 0, prepared: 0, consumed: 0, surplus: 0 }
    );
  });

  const peopleMax = Math.max(
    1,
    ...points.map((p) => p?.headcount || 0)
  );

  const quantityMax = Math.max(
    1,
    ...points.flatMap((p) =>
      p ? [p.prepared, p.consumed, p.surplus] : [0]
    )
  );

  const x = (i) => 45 + i * 65;
  const y = (value, key) => {
    const max = key === "headcount" ? peopleMax : quantityMax;
    return 220 - (value / max) * 180;
  };

  return (
    <section className="fw-history">
      <h3>10-day meal history</h3>
      <p>
        Daily totals across all meal times. People and food
        quantities use separate scales.
      </p>
<div className="fw-history-filters">
      <label>
        Quantity unit{" "}
        <select
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
        >
          <option value="meals">Meals</option>
          <option value="kg">Kilograms</option>
          <option value="litres">Litres</option>
        </select>
      </label>
      <label>
  Meal time{" "}
  <select
    value={mealFilter}
    onChange={(e) => setMealFilter(e.target.value)}
  >
    <option value="All">All meal times</option>
    <option value="Breakfast">Breakfast</option>
    <option value="Lunch">Lunch</option>
    <option value="Dinner">Dinner</option>
    <option value="Other">Snacks / Other</option>
  </select>
</label>
</div>
      {error && <p role="alert">{error}</p>}

      {!error && !points.some(Boolean) && (
        <p>No records for this unit in the last 10 days.</p>
      )}

      <div className="fw-history-scroll">
        <svg
          viewBox="0 0 650 255"
          role="img"
          aria-label="Ten-day meal history line chart"
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <line
              key={i}
              x1="45"
              x2="630"
              y1={40 + i * 45}
              y2={40 + i * 45}
              stroke="#e2e8e4"
            />
          ))}

          {metrics.map(({ key, color }) => (
            <g key={key}>
              {points.map((point, i) => {
                if (!point) return null;

                return (
                  <g key={i}>
                    {i > 0 && points[i - 1] && (
                      <line
                        x1={x(i - 1)}
                        y1={y(points[i - 1][key], key)}
                        x2={x(i)}
                        y2={y(point[key], key)}
                        stroke={color}
                        strokeWidth="2.5"
                      />
                    )}

                    <circle
                      cx={x(i)}
                      cy={y(point[key], key)}
                      r="3.5"
                      fill={color}
                    >
                      <title>
                        {days[i]}: {point[key]}{" "}
                        {key === "headcount" ? "people" : unit}
                      </title>
                    </circle>
                  </g>
                );
              })}
            </g>
          ))}

          {days.map((date, i) => (
            <text
              key={date}
              x={x(i)}
              y="242"
              textAnchor="middle"
              fontSize="10"
              fill="#64748b"
            >
              {date.slice(5)}
            </text>
          ))}
        </svg>
      </div>

      <div className="fw-history-legend">
        {metrics.map(({ key, label, color }) => (
          <span key={key}>
            <i style={{ backgroundColor: color }} />
            {label}
          </span>
        ))}
      </div>

      <small>
        Scale: people 0–{peopleMax}; quantity 0–{quantityMax} {unit}.
        Missing dates are left blank rather than treated as zero.
      </small>
    </section>
  );
}