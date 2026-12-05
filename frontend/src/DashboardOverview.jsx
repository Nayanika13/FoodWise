import { API_ROOT } from "./api";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight, Clock3, HandHeart, LayoutDashboard,
  PackageCheck, RefreshCw, Sprout
} from "lucide-react";

export default function DashboardOverview({
  institution, role, modules = [], setActive
}) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

  const loadSummary = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    try {
      const token = sessionStorage.getItem("foodwiseToken");
      const response = await fetch(
        `${API_ROOT}/listings/summary`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal
        }
      );

      if (!response.ok) {
        throw new Error("Could not load listing totals.");
      }

      const data = await response.json();
      setSummary(data);
      setUpdatedAt(new Date());
    } catch (error) {
      if (error.name !== "AbortError") {
        setError(error.message);
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadSummary(controller.signal);
    return () => controller.abort();
  }, [loadSummary]);

  const metrics = [
    {
      key: "available", label: "Available",
      description: "Ready for action", icon: PackageCheck
    },
    {
      key: "reserved", label: "Reserved",
      description: "Awaiting collection", icon: Clock3
    },
    {
      key: "collected", label: "Collected",
      description: "Completed handovers", icon: HandHeart
    }
  ];

  return (
    <div className="fw-dashboard">
      <section className="fw-dashboard-hero">
        <div className="fw-dashboard-brand">
          <span className="fw-dashboard-logo"><Sprout size={30} /></span>
          <div>
            <div className="fw-dashboard-kicker">
              FOODWISE · {role} WORKSPACE
            </div>
            <h1>
              {institution.institutionName ||
                institution.name ||
                "FoodWise Institution"}
            </h1>
          </div>
        </div>
        <p>Prevent food waste. Connect surplus with people who need it.</p>
        <span className="fw-dashboard-tagline">
          <Sprout size={15} /> Food rescued, impact created
        </span>
      </section>

      <div className="fw-dashboard-toolbar">
        <div>
          <h2>Live food overview</h2>
          <p>
            {updatedAt
              ? `Updated ${updatedAt.toLocaleTimeString()}`
              : "Workspace listing activity"}
          </p>
        </div>
        <button
          className="fw-refresh-button"
          onClick={() => loadSummary()}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={loading ? "fw-spinning" : ""}
          />
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && <p className="fw-dashboard-error">{error}</p>}

      <div className="fw-dashboard-metrics">
        {metrics.map(({ key, label, description, icon: Icon }) => (
          <article className={`fw-dashboard-metric ${key}`} key={key}>
            <div className="fw-metric-top">
              <span>{label}</span>
              <span className="fw-metric-icon"><Icon size={22} /></span>
            </div>
            <strong>{summary ? (summary[key] ?? 0) : "—"}</strong>
            <p>{description}</p>
          </article>
        ))}
      </div>
       <section className="fw-chart-container">
  <div className="fw-section-heading">
    <div>
      <h2>Listing activity</h2>
      <p>Live status distribution</p>
    </div>
    <span className="fw-data-label">Live data</span>
  </div>

  {summary ? (
    <div className="fw-activity-chart">
      {metrics.map(({ key, label }) => {
        const value = Number(summary[key] ?? 0);
        const total = metrics.reduce(
          (sum, item) => sum + Number(summary[item.key] ?? 0),
          0
        );

        return (
          <div className="fw-chart-row" key={key}>
            <div className="fw-chart-label">
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
            <div className="fw-chart-track">
              <div
                className={`fw-chart-bar ${key}`}
                style={{
                  width: `${total ? (value / total) * 100 : 0}%`
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  ) : (
    <p>{loading ? "Loading activity..." : "No activity data available."}</p>
  )}
</section>
      <section className="fw-dashboard-section">
        <h2>Explore your workspace</h2>
        <p>Quick access to your available tools</p>
        <div className="fw-dashboard-tools">
          {modules.filter(page => page !== "Dashboard").map(page => (
            <button
              className="fw-dashboard-tool"
              key={page}
              onClick={() => setActive(page)}
            >
              <span className="fw-tool-icon">
                <LayoutDashboard size={21} />
              </span>
              <span>{page}</span>
              <ArrowRight size={18} />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}