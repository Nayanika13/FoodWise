
import { useCallback, useEffect, useState } from "react";
import {
  Activity, AlertTriangle, ArrowRight, CheckCircle2,
  Clock3, Database, RefreshCw, ShieldCheck,
  Sprout, Users, Utensils, XCircle, BrainCircuit
} from "lucide-react";

import { Badge, Button, Card, PageHeader } from "./components/UI";
import "./AdminDashboard.css";
import { API_ROOT } from "./api";
const API = `${API_ROOT}/admin`;

function number(value) {
  return new Intl.NumberFormat("en-IN").format(value ?? 0);
}

function Metric({ label, value, detail, icon: Icon }) {
  return (
    <Card className="ad-metric">
      <div className="ad-metric-top">
        <span>{label}</span>
        <span className="ad-icon"><Icon size={21} /></span>
      </div>
      <strong>{number(value)}</strong>
      <p>{detail}</p>
    </Card>
  );
}

function Service({ label, status, icon: Icon }) {
  const online = status === "online";

  return (
    <div className="ad-service">
      <span className="ad-service-icon"><Icon size={19} /></span>
      <div>
        <strong>{label}</strong>
        <span>{online ? "Operational" : "Unavailable"}</span>
      </div>
      <Badge tone={online ? "success" : "danger"}>
        {online ? "Online" : "Offline"}
      </Badge>
    </div>
  );
}

export default function AdminDashboard({ modules = [], setActive }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const token = sessionStorage.getItem("foodwiseToken");
      const response = await fetch(`${API}/monitoring`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || result.error || "Unable to load dashboard data");
      }

      setData(result);
    } catch (err) {
      setError(err.message || "Could not connect to the server");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const accounts = data?.accounts;
  const listings = data?.listings;
  const roles = accounts?.byRole;

  const shortcuts = [
    { name: "User Management", description: "Manage platform accounts", icon: Users },
    { name: "Platform Monitoring", description: "Check system health and activity", icon: Activity },
    { name: "Impact Analytics", description: "Review food recovery impact", icon: Sprout },
    { name: "Forecast Performance", description: "Explore forecasting data", icon: BrainCircuit },
    { name: "Audit Logs", description: "Review administrative actions", icon: ShieldCheck }
  ];

  return (
    <div className="ad-page">
      <PageHeader
        eyebrow="FOODWISE • PLATFORM CONTROL"
        title="Admin Dashboard"
        description="Your central view of platform operations, accounts, food recovery and service health."
      />

      <Card className="ad-hero">
        <div className="ad-hero-icon"><Sprout size={29} /></div>
        <div>
          <span>PLATFORM OVERVIEW</span>
          <h2>Welcome to FoodWise Administration</h2>
          <p>Monitor the ecosystem and keep food recovery operations running smoothly.</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => loadData(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw size={16} className={refreshing ? "ad-spin" : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </Card>

      {error && (
        <div className="ad-error" role="alert">
          <AlertTriangle size={19} />
          <span>{error}</span>
          <button onClick={() => loadData(true)}>Retry</button>
        </div>
      )}

      {loading && !data ? (
        <Card className="ad-loading">
          <RefreshCw size={22} className="ad-spin" />
          Loading platform overview...
        </Card>
      ) : data ? (
        <>
          <section className="ad-section">
            <div className="ad-heading">
              <div>
                <h2>Account overview</h2>
                <p>Platform-wide registered institutions and account status</p>
              </div>
              <Users size={21} />
            </div>

            <div className="ad-grid">
              <Metric label="Total accounts" value={accounts.total} detail="Registered platform accounts" icon={Users} />
              <Metric label="Active accounts" value={accounts.active} detail="Currently active accounts" icon={CheckCircle2} />
              <Metric label="Suspended accounts" value={accounts.suspended} detail="Restricted accounts" icon={XCircle} />
              <Metric label="Total food listings" value={Object.values(listings).reduce((sum, value) => sum + value, 0)} detail="Across all listing statuses" icon={Utensils} />
            </div>
          </section>

          <div className="ad-two-column">
            <Card className="ad-panel">
              <div className="ad-heading">
                <div>
                  <h2>Community distribution</h2>
                  <p>Accounts by workspace role</p>
                </div>
                <Users size={20} />
              </div>

              {[
                ["Providers", roles.providers],
                ["Retailers", roles.retailers],
                ["NGOs", roles.ngos],
                ["Administrators", roles.admins]
              ].map(([label, value]) => (
                <div className="ad-role-row" key={label}>
                  <span>{label}</span>
                  <strong>{number(value)}</strong>
                </div>
              ))}
            </Card>

            <Card className="ad-panel">
              <div className="ad-heading">
                <div>
                  <h2>Food listing activity</h2>
                  <p>Current listing status distribution</p>
                </div>
                <Utensils size={20} />
              </div>

              {[
                ["Available", listings.available],
                ["Reserved", listings.reserved],
                ["Collected", listings.collected],
                ["Expired", listings.expired]
              ].map(([label, value]) => (
                <div className="ad-role-row" key={label}>
                  <span>{label}</span>
                  <strong>{number(value)}</strong>
                </div>
              ))}
            </Card>
          </div>

          <section className="ad-section">
            <div className="ad-heading">
              <div>
                <h2>System health</h2>
                <p>Live status of connected platform services</p>
              </div>
              <Activity size={21} />
            </div>

            <Card className="ad-services">
              <Service label="Backend API" status={data.services.backend} icon={Activity} />
              <Service label="Database" status={data.services.database} icon={Database} />
              <Service label="AI forecasting" status={data.services.ai.status} icon={BrainCircuit} />
            </Card>
          </section>

          <section className="ad-section">
            <div className="ad-heading">
              <div>
                <h2>Administration tools</h2>
                <p>Quick access to your platform management modules</p>
              </div>
              <ShieldCheck size={21} />
            </div>

            <div className="ad-shortcuts">
              {shortcuts.filter(item => modules.includes(item.name)).map(item => {
                const Icon = item.icon;

                return (
                  <button
                    className="ad-shortcut"
                    key={item.name}
                    onClick={() => setActive(item.name)}
                  >
                    <span className="ad-shortcut-icon"><Icon size={21} /></span>
                    <span className="ad-shortcut-copy">
                      <strong>{item.name}</strong>
                      <small>{item.description}</small>
                    </span>
                    <ArrowRight size={18} />
                  </button>
                );
              })}
            </div>
          </section>

          <div className="ad-footer">
            <Clock3 size={15} />
            Last checked: {data.checkedAt ? new Date(data.checkedAt).toLocaleString("en-IN") : "—"}
          </div>
        </>
      ) : null}
    </div>
  );
}
