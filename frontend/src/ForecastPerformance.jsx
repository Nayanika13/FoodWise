
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  CalendarDays,
  ChartNoAxesCombined,
  Clock3,
  PackageCheck,
  RefreshCw,
  Sprout,
  TrendingUp,
  Users
} from "lucide-react";

import { Badge, Button, Card, PageHeader } from "./components/UI";
import "./ForecastPerformance.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/admin`;

function formatNumber(value) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2
  }).format(value || 0);
}

function MetricCard({ label, value, description, icon: Icon }) {
  return (
    <Card className="fp-metric-card">
      <div className="fp-metric-heading">
        <span>{label}</span>
        <span className="fp-metric-icon">
          <Icon size={21} />
        </span>
      </div>
      <strong className="fp-metric-value">{value}</strong>
      <p>{description}</p>
    </Card>
  );
}

function EmptyState({ children }) {
  return (
    <div className="fp-empty">
      <Sprout size={24} />
      <p>{children}</p>
    </div>
  );
}

function BarRow({ label, value, maximum, detail }) {
  const percentage = maximum > 0
    ? Math.max(0, (value / maximum) * 100)
    : 0;

  return (
    <div className="fp-bar-row">
      <div className="fp-bar-label">
        <span>{label}</span>
        <strong>{detail}</strong>
      </div>
      <div className="fp-bar-track">
        <div
          className="fp-bar-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export default function ForecastPerformance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchPerformance = useCallback(async (manual = false) => {
    if (manual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const token = sessionStorage.getItem("foodwiseToken");

      const response = await fetch(
        `${API}/forecast-performance`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to retrieve forecast performance"
        );
      }

      setData(result);
    } catch (err) {
      setError(err.message || "Could not connect to the analytics service");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPerformance();
  }, [fetchPerformance]);

  const summary = data?.summary;
  const byUnit = data?.byUnit || [];
  const byMealType = data?.byMealType || [];
  const dailyTrend = data?.dailyTrend || [];
  const providers = data?.topProviders || [];

  return (
    <div className="fp-page">
      <div className="fp-header-row">
        <PageHeader
          eyebrow="FOODWISE • AI PERFORMANCE"
          title="Forecast Performance"
          description="Monitor historical meal data, demand patterns, preparation efficiency and AI service health."
        />

        <Button
          variant="secondary"
          onClick={() => fetchPerformance(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "fp-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {error && (
        <div className="fp-error" role="alert">
          <AlertTriangle size={19} />
          <span>{error}</span>
          <button onClick={() => fetchPerformance(true)}>Retry</button>
        </div>
      )}

      {loading && !data ? (
        <Card className="fp-loading">
          <RefreshCw size={23} className="fp-spin" />
          <span>Loading forecast performance...</span>
        </Card>
      ) : data ? (
        <>
          <Card className="fp-model-banner">
            <div className="fp-model-icon">
              <BrainCircuit size={27} />
            </div>

            <div className="fp-model-copy">
              <span>AI FORECASTING SERVICE</span>
              <strong>
                {data.aiStatus?.model || "Model information unavailable"}
              </strong>
              <p>
                Forecasting method: historical per-capita and
                historical-average calculations.
              </p>
            </div>

            <Badge tone={data.aiStatus?.status === "ok" ? "success" : "danger"}>
              {data.aiStatus?.status === "ok" ? "Service online" : "Service unavailable"}
            </Badge>
          </Card>

          <section className="fp-section">
            <div className="fp-section-heading">
              <div>
                <h2>Historical data coverage</h2>
                <p>Actual meal records available across the platform</p>
              </div>
              <ChartNoAxesCombined size={21} />
            </div>

            <div className="fp-metric-grid">
              <MetricCard
                label="Meal records"
                value={formatNumber(summary?.totalRecords)}
                description="Historical records analyzed"
                icon={PackageCheck}
              />
              <MetricCard
                label="People served"
                value={formatNumber(summary?.totalHeadcount)}
                description="Combined recorded headcount"
                icon={Users}
              />
              <MetricCard
                label="Contributing institutions"
                value={formatNumber(summary?.institutionsContributing)}
                description="Institutions with meal records"
                icon={Activity}
              />
              <MetricCard
                label="Data coverage"
                value={
                  summary?.firstRecordDate
                    ? new Date(summary.firstRecordDate).toLocaleDateString("en-IN")
                    : "—"
                }
                description={
                  summary?.lastRecordDate
                    ? `Latest record: ${new Date(summary.lastRecordDate).toLocaleDateString("en-IN")}`
                    : "No historical records yet"
                }
                icon={CalendarDays}
              />
            </div>
          </section>

          <section className="fp-section">
            <div className="fp-section-heading">
              <div>
                <h2>Preparation and consumption</h2>
                <p>Historical quantities and operational rates, separated by unit</p>
              </div>
              <TrendingUp size={21} />
            </div>

            {byUnit.length > 0 ? (
              <div className="fp-metric-grid">
                {byUnit.map((item) => (
                  <Card
                    className="fp-unit-card"
                    key={item.unit}
                  >
                    <div className="fp-unit-heading">
                      <h3>{item.unit}</h3>
                      <Badge tone="neutral">{item.records} records</Badge>
                    </div>

                    <div className="fp-quantity-row">
                      <span>Prepared</span>
                      <strong>{formatNumber(item.prepared)} {item.unit}</strong>
                    </div>
                    <div className="fp-quantity-row">
                      <span>Consumed</span>
                      <strong>{formatNumber(item.consumed)} {item.unit}</strong>
                    </div>
                    <div className="fp-quantity-row">
                      <span>Surplus</span>
                      <strong>{formatNumber(item.surplus)} {item.unit}</strong>
                    </div>

                    <div className="fp-rate-grid">
                      <div>
                        <span>Consumption rate</span>
                        <strong>{formatNumber(item.consumptionRate)}%</strong>
                      </div>
                      <div>
                        <span>Surplus rate</span>
                        <strong>{formatNumber(item.surplusRate)}%</strong>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <EmptyState>No historical meal quantities are available yet.</EmptyState>
              </Card>
            )}
          </section>

          <section className="fp-section">
            <div className="fp-section-heading">
              <div>
                <h2>Meal-type analysis</h2>
                <p>Preparation and consumption patterns for each meal type</p>
              </div>
              <Activity size={21} />
            </div>

            <Card className="fp-chart-card">
              {byMealType.length > 0 ? (
                <div className="fp-meal-list">
                  {byMealType.map((item) => (
                    <div
                      className="fp-meal-row"
                      key={`${item.mealType}-${item.unit}`}
                    >
                      <div className="fp-meal-title">
                        <strong>{item.mealType}</strong>
                        <Badge tone="neutral">{item.unit}</Badge>
                      </div>
                      <div className="fp-meal-details">
                        <span>{item.records} records</span>
                        <span>Prepared: {formatNumber(item.prepared)}</span>
                        <span>Consumed: {formatNumber(item.consumed)}</span>
                        <span>Surplus: {formatNumber(item.surplus)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState>No meal-type data is available.</EmptyState>
              )}
            </Card>
          </section>

          <section className="fp-section">
            <div className="fp-section-heading">
              <div>
                <h2>Historical trends</h2>
                <p>Daily recorded meal quantities, grouped by unit</p>
              </div>
              <Clock3 size={21} />
            </div>

            <Card className="fp-chart-card">
              {dailyTrend.length > 0 ? (
                <div className="fp-trend-list">
                  {dailyTrend.map((item, index) => (
                    <div
                      className="fp-trend-row"
                      key={`${item.date}-${item.unit}-${index}`}
                    >
                      <div>
                        <strong>{item.date}</strong>
                        <span>{item.records} record(s) • {item.unit}</span>
                      </div>
                      <div className="fp-trend-values">
                        <span>Prepared: {formatNumber(item.prepared)}</span>
                        <span>Consumed: {formatNumber(item.consumed)}</span>
                        <span>Surplus: {formatNumber(item.surplus)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState>No daily historical trends are available.</EmptyState>
              )}
            </Card>
          </section>

          <section className="fp-section">
            <div className="fp-section-heading">
              <div>
                <h2>Institution contributions</h2>
                <p>Institutions contributing historical meal records</p>
              </div>
              <Users size={21} />
            </div>

            <Card className="fp-ranking-card">
              {providers.length > 0 ? (
                <div className="fp-bars">
                  {providers.map((item) => (
                    <BarRow
                      key={item.institutionId}
                      label={item.institutionName}
                      value={item.records}
                      maximum={Math.max(
                        ...providers.map((entry) => entry.records),
                        1
                      )}
                      detail={`${item.records} records • ${formatNumber(item.headcount)} people`}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState>No institutions have contributed meal records yet.</EmptyState>
              )}
            </Card>
          </section>

          <Card className="fp-accuracy-note">
            <div>
              <AlertTriangle size={20} />
              <strong>Forecast accuracy is not yet measurable</strong>
            </div>
            <p>
              FoodWise currently generates historical-average and
              per-capita predictions. Prediction outcomes are not yet
              stored alongside actual meal results, so MAE, RMSE and
              accuracy percentages are intentionally not displayed.
            </p>
          </Card>

          <p className="fp-footnote">
            All quantities are based on recorded meal data. Measurement
            units are kept separate. Consumption and surplus rates are
            historical operational indicators, not measures of AI
            prediction accuracy.
          </p>
        </>
      ) : null}
    </div>
  );
}
