
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  Building2,
  CheckCircle2,
  Clock3,
  Database,
  HandHeart,
  PackageCheck,
  RefreshCw,
  Server,
  ShieldCheck,
  Store,
  Users,
  XCircle
} from "lucide-react";

import { Button, Card, PageHeader } from "./components/UI";
import "./PlatformMonitoring.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/admin`;

function getToken() {
  return sessionStorage.getItem("foodwiseToken");
}

function ServiceStatus({ name, status, detail, icon: Icon }) {
  const online = status === "online";

  return (
    <div className="pm-service">
      <div className="pm-service-icon">
        <Icon size={21} />
      </div>

      <div className="pm-service-info">
        <strong>{name}</strong>
        <span>{detail || (online ? "Operational" : "Unavailable")}</span>
      </div>

      <span className={`pm-status ${online ? "is-online" : "is-offline"}`}>
        <span className="pm-status-dot" />
        {online ? "Online" : "Offline"}
      </span>
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, description }) {
  return (
    <Card className="pm-metric-card">
      <div className="pm-metric-top">
        <span>{label}</span>
        <span className="pm-metric-icon">
          <Icon size={20} />
        </span>
      </div>

      <strong className="pm-metric-value">{value ?? "—"}</strong>
      <span className="pm-metric-description">{description}</span>
    </Card>
  );
}

function DistributionRow({ label, value, total, colorClass }) {
  const percentage = total > 0
    ? Math.round((value / total) * 100)
    : 0;

  return (
    <div className="pm-distribution-row">
      <div className="pm-distribution-label">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>

      <div className="pm-progress-track">
        <div
          className={`pm-progress-fill ${colorClass}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export default function PlatformMonitoring() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchMonitoring = useCallback(async (manual = false) => {
    if (manual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch(`${API}/monitoring`, {
        headers: {
          Authorization: `Bearer ${getToken()}`
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to retrieve monitoring data"
        );
      }

      setData(result);
    } catch (err) {
      setError(err.message || "Could not connect to the monitoring service");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMonitoring();
  }, [fetchMonitoring]);

  const formatCheckedAt = (value) => {
    if (!value) return "Not available";

    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  const services = data?.services;
  const accounts = data?.accounts;
  const listings = data?.listings;
  const audit = data?.auditActivity;

  const onlineCount = services
    ? [
        services.backend,
        services.database,
        services.ai?.status
      ].filter((status) => status === "online").length
    : 0;

  return (
    <div className="pm-page">
      <div className="pm-header-row">
        <PageHeader
          eyebrow="ADMINISTRATION • SYSTEM HEALTH"
          title="Platform Monitoring"
          description="Monitor FoodWise services, accounts, listings and administrative activity."
        />

        <Button
          variant="secondary"
          onClick={() => fetchMonitoring(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "pm-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {error && (
        <div className="pm-error">
          <AlertTriangle size={19} />
          <span>{error}</span>
          <button onClick={() => fetchMonitoring(true)}>
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <Card className="pm-loading">
          <RefreshCw size={22} className="pm-spin" />
          <span>Loading live platform metrics...</span>
        </Card>
      ) : data ? (
        <>
          <Card className="pm-health-banner">
            <div className="pm-health-icon">
              {onlineCount === 3
                ? <CheckCircle2 size={25} />
                : <AlertTriangle size={25} />
              }
            </div>

            <div className="pm-health-copy">
              <strong>
                {onlineCount === 3
                  ? "All systems operational"
                  : `${onlineCount} of 3 services online`
                }
              </strong>
              <span>
                {onlineCount === 3
                  ? "Backend, database and AI service are responding."
                  : "One or more services require attention."
                }
              </span>
            </div>

            <span className="pm-health-count">
              {onlineCount}/3
            </span>
          </Card>

          <section className="pm-section">
            <div className="pm-section-heading">
              <div>
                <h2>Service health</h2>
                <p>Current connectivity of platform services</p>
              </div>
              <Activity size={20} />
            </div>

            <Card className="pm-service-card">
              <ServiceStatus
                name="Backend API"
                status={services?.backend}
                detail="Express server"
                icon={Server}
              />

              <ServiceStatus
                name="Database"
                status={services?.database}
                detail="MongoDB connection"
                icon={Database}
              />

              <ServiceStatus
                name="AI forecasting"
                status={services?.ai?.status}
                detail={services?.ai?.model || "Forecasting service"}
                icon={BrainCircuit}
              />
            </Card>
          </section>

          <section className="pm-section">
            <div className="pm-section-heading">
              <div>
                <h2>Account overview</h2>
                <p>Registered institutions across FoodWise</p>
              </div>
              <Users size={20} />
            </div>

            <div className="pm-metric-grid">
              <MetricCard
                label="Total accounts"
                value={accounts?.total}
                icon={Users}
                description="All registered accounts"
              />
              <MetricCard
                label="Active accounts"
                value={accounts?.active}
                icon={ShieldCheck}
                description="Accounts currently active"
              />
              <MetricCard
                label="Suspended accounts"
                value={accounts?.suspended}
                icon={XCircle}
                description="Restricted accounts"
              />
            </div>

            <Card className="pm-detail-card">
              <h3>Account distribution</h3>

              <DistributionRow
                label="Providers"
                value={accounts?.byRole?.providers ?? 0}
                total={accounts?.total ?? 0}
                colorClass="pm-provider"
              />

              <DistributionRow
                label="Retailers"
                value={accounts?.byRole?.retailers ?? 0}
                total={accounts?.total ?? 0}
                colorClass="pm-retailer"
              />

              <DistributionRow
                label="NGOs"
                value={accounts?.byRole?.ngos ?? 0}
                total={accounts?.total ?? 0}
                colorClass="pm-ngo"
              />

              <DistributionRow
                label="Administrators"
                value={accounts?.byRole?.admins ?? 0}
                total={accounts?.total ?? 0}
                colorClass="pm-admin"
              />
            </Card>
          </section>

          <section className="pm-section">
            <div className="pm-section-heading">
              <div>
                <h2>Food listing activity</h2>
                <p>Current listing counts by recorded status</p>
              </div>
              <PackageCheck size={20} />
            </div>

            <div className="pm-metric-grid">
              <MetricCard
                label="Available"
                value={listings?.available}
                icon={Store}
                description="Listings marked available"
              />
              <MetricCard
                label="Reserved"
                value={listings?.reserved}
                icon={HandHeart}
                description="Listings reserved by NGOs"
              />
              <MetricCard
                label="Collected"
                value={listings?.collected}
                icon={PackageCheck}
                description="Listings marked collected"
              />
              <MetricCard
                label="Expired"
                value={listings?.expired}
                icon={Clock3}
                description="Listings marked expired"
              />
            </div>
          </section>

          <section className="pm-section">
            <div className="pm-section-heading">
              <div>
                <h2>Administrative activity</h2>
                <p>Recorded account-status changes</p>
              </div>
              <Building2 size={20} />
            </div>

            <div className="pm-metric-grid pm-audit-grid">
              <MetricCard
                label="Suspensions"
                value={audit?.suspensions}
                icon={XCircle}
                description="Recorded suspension events"
              />
              <MetricCard
                label="Reactivations"
                value={audit?.reactivations}
                icon={CheckCircle2}
                description="Recorded reactivation events"
              />
            </div>
          </section>

          <div className="pm-last-checked">
            <Clock3 size={15} />
            Last checked: {formatCheckedAt(data.checkedAt)}
          </div>
        </>
      ) : (
        !error && (
          <Card className="pm-loading">
            No monitoring data is available.
          </Card>
        )
      )}
    </div>
  );
}
