
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Award,
  CalendarDays,
  HandHeart,
  PackageCheck,
  RefreshCw,
  Sprout,
  TrendingUp,
  Users
} from "lucide-react";

import { Badge, Button, Card, PageHeader } from "./components/UI";
import "./ImpactAnalytics.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/admin`;

function getDateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2
  }).format(value || 0);
}

function MetricCard({ label, value, description, icon: Icon }) {
  return (
    <Card className="ia-metric-card">
      <div className="ia-metric-heading">
        <span>{label}</span>
        <span className="ia-metric-icon">
          <Icon size={21} />
        </span>
      </div>

      <strong className="ia-metric-value">{value}</strong>
      <p>{description}</p>
    </Card>
  );
}

function BarRow({ label, value, maximum, detail }) {
  const percentage = maximum > 0
    ? Math.max(0, (value / maximum) * 100)
    : 0;

  return (
    <div className="ia-bar-row">
      <div className="ia-bar-label">
        <span>{label}</span>
        <strong>{detail || formatNumber(value)}</strong>
      </div>

      <div className="ia-bar-track">
        <div
          className="ia-bar-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function EmptyState({ children }) {
  return (
    <div className="ia-empty">
      <Sprout size={25} />
      <p>{children}</p>
    </div>
  );
}

export default function ImpactAnalytics() {
  const [data, setData] = useState(null);
  const [from, setFrom] = useState(getDateOffset(29));
  const [to, setTo] = useState(getDateOffset(0));
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(async (manual = false) => {
    if (manual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const token = sessionStorage.getItem("foodwiseToken");

      const params = new URLSearchParams({ from, to });

      const response = await fetch(
        `${API}/impact-analytics?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to retrieve impact analytics"
        );
      }

      setData(result);
    } catch (err) {
      setError(
        err.message || "Could not connect to the analytics service"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [from, to]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const unitTotals = data?.rescuedFood?.byUnit || [];
  const dailyTrend = data?.dailyTrend || [];
  const sourceBreakdown = data?.sourceBreakdown || [];
  const providers = data?.topProviders || [];
  const ngos = data?.topNgos || [];
  const activity = data?.listingActivity || [];

  const totalReceivedListings =
    data?.rescuedFood?.totalReceivedListings || 0;

  const totalListings = activity.reduce(
    (sum, item) => sum + item.count,
    0
  );

  const totalTrendByUnit = unitTotals.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const topSource = sourceBreakdown.length
    ? sourceBreakdown.reduce((best, item) =>
        item.quantity > best.quantity ? item : best
      )
    : null;

  const activityLabels = {
    available: "Available",
    reserved: "Reserved",
    collected: "Collected",
    expired: "Expired"
  };

  const activityColors = {
    available: "available",
    reserved: "reserved",
    collected: "collected",
    expired: "expired"
  };

  const sourceLabels = {
    mess: "College mess",
    caterer: "Caterer",
    retailer: "Retail partner"
  };

  return (
    <div className="ia-page">
      <div className="ia-header-row">
        <PageHeader
          eyebrow="FOODWISE • SOCIAL IMPACT"
          title="Impact Analytics"
          description="Measure verified food recovery, contributions and redistribution activity across the platform."
        />

        <Button
          variant="secondary"
          onClick={() => fetchAnalytics(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "ia-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      <Card className="ia-filter-card">
        <div className="ia-filter-title">
          <CalendarDays size={19} />
          <div>
            <strong>Reporting period</strong>
            <span>Choose a date range for impact metrics</span>
          </div>
        </div>

        <div className="ia-filter-controls">
          <label>
            From
            <input
              type="date"
              value={from}
              max={to}
              onChange={(event) => setFrom(event.target.value)}
            />
          </label>

          <label>
            To
            <input
              type="date"
              value={to}
              min={from}
              onChange={(event) => setTo(event.target.value)}
            />
          </label>

          <Button
            onClick={() => fetchAnalytics(true)}
            disabled={loading || refreshing || !from || !to || from > to}
          >
            Apply dates
          </Button>
        </div>
      </Card>

      {error && (
        <div className="ia-error" role="alert">
          <AlertTriangle size={19} />
          <span>{error}</span>
          <button onClick={() => fetchAnalytics(true)}>
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <Card className="ia-loading">
          <RefreshCw size={23} className="ia-spin" />
          <span>Loading impact analytics...</span>
        </Card>
      ) : data ? (
        <>
          <Card className="ia-impact-banner">
            <div className="ia-impact-icon">
              <HandHeart size={27} />
            </div>

            <div className="ia-impact-copy">
              <span>VERIFIED FOOD RECOVERY</span>
              <strong>
                {formatNumber(totalReceivedListings)} successful receipts
              </strong>
              <p>
                Only confirmed NGO receipts with recorded quantities
                are included in rescued-food totals.
              </p>
            </div>

            <Badge tone={totalReceivedListings > 0 ? "success" : "neutral"}>
              {totalReceivedListings > 0
                ? "Receipts recorded"
                : "Awaiting verified receipts"}
            </Badge>
          </Card>

          <section className="ia-section">
            <div className="ia-section-heading">
              <div>
                <h2>Recovery overview</h2>
                <p>Confirmed food quantities, grouped by measurement unit</p>
              </div>
              <Sprout size={21} />
            </div>

            {unitTotals.length > 0 ? (
              <div className="ia-metric-grid">
                {unitTotals.map((item) => (
                  <MetricCard
                    key={item._id}
                    label={`Food received (${item._id})`}
                    value={formatNumber(item.quantity)}
                    description={`${item.listings} confirmed listing(s)`}
                    icon={PackageCheck}
                  />
                ))}
              </div>
            ) : (
              <Card>
                <EmptyState>
                  No verified food receipts were recorded in this period.
                  New successful NGO collections will appear here.
                </EmptyState>
              </Card>
            )}
          </section>

          <section className="ia-section">
            <div className="ia-section-heading">
              <div>
                <h2>Collection activity</h2>
                <p>Daily confirmed receipts, grouped by measurement unit</p>
              </div>
              <TrendingUp size={21} />
            </div>

            <Card className="ia-chart-card">
              {dailyTrend.length > 0 ? (
                <div className="ia-trend-list">
                  {dailyTrend.map((item, index) => (
                    <div
                      className="ia-trend-item"
                      key={`${item._id.date}-${item._id.unit}-${index}`}
                    >
                      <span>{item._id.date}</span>
                      <strong>
                        {formatNumber(item.quantity)} {item._id.unit}
                      </strong>
                      <small>{item.listings} listing(s)</small>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState>
                  No daily collection data is available for this period.
                </EmptyState>
              )}
            </Card>
          </section>

          <section className="ia-section">
            <div className="ia-section-heading">
              <div>
                <h2>Listing activity</h2>
                <p>Listings created during the selected reporting period</p>
              </div>
              <Activity size={21} />
            </div>

            <Card className="ia-chart-card">
              {activity.length > 0 ? (
                <div className="ia-bars">
                  {activity.map((item) => (
                    <BarRow
                      key={item._id}
                      label={activityLabels[item._id] || item._id}
                      value={item.count}
                      maximum={Math.max(
                        ...activity.map((entry) => entry.count),
                        1
                      )}
                      detail={`${item.count} listing(s)`}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState>
                  No listings were created during this period.
                </EmptyState>
              )}

              <div className="ia-total-line">
                <span>Total listings created</span>
                <strong>{formatNumber(totalListings)}</strong>
              </div>
            </Card>
          </section>

          <section className="ia-section">
            <div className="ia-section-heading">
              <div>
                <h2>Contribution sources</h2>
                <p>Verified received quantities by food source and unit</p>
              </div>
              <Users size={21} />
            </div>

            <Card className="ia-chart-card">
              {sourceBreakdown.length > 0 ? (
                <div className="ia-bars">
                  {sourceBreakdown.map((item, index) => {
                    const unitMaximum = Math.max(
                      ...sourceBreakdown
                        .filter((entry) => entry._id.unit === item._id.unit)
                        .map((entry) => entry.quantity),
                      1
                    );

                    return (
                      <BarRow
                        key={`${item._id.sourceType}-${item._id.unit}-${index}`}
                        label={`${sourceLabels[item._id.sourceType] || item._id.sourceType} (${item._id.unit})`}
                        value={item.quantity}
                        maximum={unitMaximum}
                        detail={`${formatNumber(item.quantity)} ${item._id.unit}`}
                      />
                    );
                  })}
                </div>
              ) : (
                <EmptyState>
                  Source contributions will appear after verified receipts.
                </EmptyState>
              )}

              {topSource && (
                <div className="ia-highlight-line">
                  <Award size={18} />
                  <span>
                    Largest individual source contribution:
                    <strong>
                      {" "}
                      {sourceLabels[topSource._id.sourceType] || topSource._id.sourceType}
                    </strong>
                    {" "}({formatNumber(topSource.quantity)} {topSource._id.unit})
                  </span>
                </div>
              )}
            </Card>
          </section>

          <div className="ia-leaderboard-grid">
            <section className="ia-section">
              <div className="ia-section-heading">
                <div>
                  <h2>Top contributors</h2>
                  <p>Providers and retailers by verified received quantity</p>
                </div>
                <Award size={21} />
              </div>

              <Card className="ia-ranking-card">
                {providers.length > 0 ? (
                  providers.map((item, index) => (
                    <div
                      className="ia-ranking-row"
                      key={`${item.institutionName}-${item.unit}-${index}`}
                    >
                      <span className="ia-rank">{index + 1}</span>
                      <div>
                        <strong>{item.institutionName}</strong>
                        <small>
                          {item.role || "Contributor"} • {item.listings} listing(s)
                        </small>
                      </div>
                      <b>{formatNumber(item.quantity)} {item.unit}</b>
                    </div>
                  ))
                ) : (
                  <EmptyState>No verified contributors to rank yet.</EmptyState>
                )}
              </Card>
            </section>

            <section className="ia-section">
              <div className="ia-section-heading">
                <div>
                  <h2>NGO participation</h2>
                  <p>Organizations by verified received quantity</p>
                </div>
                <HandHeart size={21} />
              </div>

              <Card className="ia-ranking-card">
                {ngos.length > 0 ? (
                  ngos.map((item, index) => (
                    <div
                      className="ia-ranking-row"
                      key={`${item.institutionName}-${item.unit}-${index}`}
                    >
                      <span className="ia-rank">{index + 1}</span>
                      <div>
                        <strong>{item.institutionName}</strong>
                        <small>{item.listings} received listing(s)</small>
                      </div>
                      <b>{formatNumber(item.quantity)} {item.unit}</b>
                    </div>
                  ))
                ) : (
                  <EmptyState>No verified NGO receipts to rank yet.</EmptyState>
                )}
              </Card>
            </section>
          </div>

          <p className="ia-footnote">
            Reporting period: {data.period.from} to {data.period.to} (UTC).
            Different measurement units are kept separate and are never added
            together. Listing activity and verified food recovery are separate
            measures.
          </p>
        </>
      ) : null}
    </div>
  );
}
