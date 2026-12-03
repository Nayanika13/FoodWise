import { useState } from "react";
import {
  ArrowRight, ChartNoAxesCombined, ClipboardList,
  HandHeart, LayoutDashboard, LogOut, Menu,
  PackageCheck, Sprout, Store, Users, X
} from "lucide-react";

import AccessScreen from "./AccessScreen";
import LandingScreen from "./LandingScreen";
import SurplusListings from "./SurplusListings";
import RetailExpiryTracking from "./RetailExpiryTracking";
import Redistribution from "./Redistribution";
import DashboardOverview from "./DashboardOverview";
import MealRecords from "./MealRecords";
import Forecasting from "./Forecasting";
import "./App.css";
import UserManagement from "./UserManagement";
import PlatformMonitoring from "./PlatformMonitoring";
import ImpactAnalytics from "./ImpactAnalytics";
import AuditLogs from "./AuditLogs";
import AdminDashboard from "./AdminDashboard";
import ForecastPerformance from "./ForecastPerformance";
const modules = {
  Provider: [
    "Dashboard", "Meal Records", "Surplus Listings", "Forecasting"
  ],
  Retail: [
    "Dashboard",  "Expiry Tracking", "Surplus Listings"
  ],
  NGO: [
    "Dashboard", "Marketplace", "Claims", "Collections"
  ],
  Admin: [
    "Dashboard",
    "User Management",
    "Platform Monitoring",
    "Impact Analytics",
    "Forecast Performance",
    "Audit Logs"
  ]
};

const icons = {
  Dashboard: LayoutDashboard,
  "Meal Records": ClipboardList,
  "Surplus Listings": HandHeart,
  Forecasting: ChartNoAxesCombined,
  Inventory: Store,
  "Expiry Tracking": ClipboardList,
  Marketplace: Store,
  Claims: HandHeart,
  Collections: PackageCheck,
    "User Management": Users,
  "Platform Monitoring": ChartNoAxesCombined,
  "Impact Analytics": Sprout,
  "Forecast Performance": ChartNoAxesCombined,
  "Audit Logs": ClipboardList
};

function readSession() {
  try {
    const token = sessionStorage.getItem("foodwiseToken");
    const institution = JSON.parse(
      sessionStorage.getItem("foodwiseInstitution") || "null"
    );

    if (!token || !institution) return null;

    const role =
      institution.role === "Retailer" ? "Retail" : institution.role;

    return modules[role] ? { institution, role } : null;
  } catch {
    return null;
  }
}

function Landing({ navigate }) {
  const [selected, setSelected] = useState(0);

  const stages = [
    {
      name: "Forecast", label: "Prevent",
      color: "forecast", icon: ChartNoAxesCombined,
      title: "Anticipate surplus",
      description: "Identify potential excess food before it becomes waste.",
      metric: "Demand intelligence"
    },
    {
      name: "List", label: "Connect",
      color: "listing", icon: ClipboardList,
      title: "Make surplus visible",
      description: "Publish quantities, expiry dates, photos and pickup details.",
      metric: "Surplus inventory"
    },
    {
      name: "Redistribute", label: "Recover",
      color: "recovery", icon: HandHeart,
      title: "Coordinate recovery",
      description: "Help NGOs discover, reserve and collect available food.",
      metric: "NGO coordination"
    }
  ];

  const partners = [
    {
      title: "Food providers", icon: Users, color: "forecast",
      description: "Manage food records and surplus."
    },
    {
      title: "Retailers", icon: Store, color: "listing",
      description: "Track inventory, expiry and offers."
    },
    {
      title: "NGOs", icon: HandHeart, color: "recovery",
      description: "Discover, reserve and collect food."
    }
  ];

  const current = stages[selected];
  const StageIcon = current.icon;

  return (
    <div className="fw-public">
      <header className="fw-header">
      <div className="fw-brand">
  <span className="fw-logo">
    <Sprout size={25} />
  </span>
  <span className="fw-brand-text">FoodWise</span>
</div>

        <div className="fw-actions">
          <button className="fw-outline" onClick={() => navigate("Login")}>
            Log in
          </button>
          <button className="fw-primary" onClick={() => navigate("Register")}>
            Sign up <ArrowRight size={17} />
          </button>
        </div>
      </header>

      <main className="fw-container">
        <section className="fw-hero">
          <div className="fw-hero-copy">
            <span className="fw-eyebrow">
              <Sprout size={15} /> SMARTER FOOD ECOSYSTEM
            </span>
            <h1>Food saved.<br /><em>Impact multiplied.</em></h1>
            <p>
              Forecast, manage and redistribute surplus food across
              providers, retailers and NGOs.
            </p>
            <button
              className="fw-primary"
              onClick={() => navigate("Register")}
            >
              Explore your workspace <ArrowRight size={18} />
            </button>
          </div>

          <div className="fw-journey">
            <div className="fw-journey-top">
              <span className="fw-journey-mark"><Sprout size={23} /></span>
              <span>THE FOODWISE LOOP</span>
            </div>
            <h2>From surplus to impact</h2>

            <div className="fw-stage-tabs">
              {stages.map((stage, index) => {
                const Icon = stage.icon;
                return (
                  <button
                    key={stage.name}
                    className={`fw-stage fw-${stage.color} ${
                      selected === index ? "fw-stage-active" : ""
                    }`}
                    aria-pressed={selected === index}
                    onClick={() => setSelected(index)}
                  >
                    <Icon size={19} /> {stage.name}
                  </button>
                );
              })}
            </div>

            <div className={`fw-stage-detail fw-${current.color}`}>
              <span className="fw-detail-icon"><StageIcon size={27} /></span>
              <div>
                <span className="fw-detail-label">{current.label}</span>
                <h3>{current.title}</h3>
                <p>{current.description}</p>
                <span className="fw-detail-metric">{current.metric}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="fw-section">
          <span className="fw-kicker">YOUR WORKSPACE</span>
          <h2>Built for every partner</h2>
          <div className="fw-grid">
            {partners.map(partner => {
              const Icon = partner.icon;
              return (
                <article
                  key={partner.title}
                  className={`fw-card fw-${partner.color}`}
                >
                  <span className="fw-partner-icon"><Icon size={25} /></span>
                  <h3>{partner.title}</h3>
                  <p>{partner.description}</p>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="fw-footer">
        <div>
          <h2>Ready to make an impact?</h2>
          <p>Select your institution workspace to get started.</p>
        </div>
        <div className="fw-actions">
          <button className="fw-outline" onClick={() => navigate("Login")}>
            Log in
          </button>
          <button className="fw-primary" onClick={() => navigate("Register")}>
            Sign up <ArrowRight size={17} />
          </button>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(readSession);
  const [screen, setScreen] = useState("Landing");
  const [active, setActive] = useState("Dashboard");
  const [menu, setMenu] = useState(false);

  function navigate(page) {
    if (page === "Dashboard") {
      const current = readSession();
      if (current) {
        setSession(current);
        setActive("Dashboard");
        setMenu(false);
      }
    } else {
      setScreen(page);
    }
  }

  function logout() {
    sessionStorage.removeItem("foodwiseToken");
    sessionStorage.removeItem("foodwiseInstitution");
    setSession(null);
    setScreen("Landing");
    setActive("Dashboard");
    setMenu(false);
  }

  if (!session) {
    if (screen === "Landing") {
      return <LandingScreen navigate={navigate} />;
    }

    return (
      <AccessScreen
        key={screen}
        mode={screen}
        role="Provider"
        setRole={() => {}}
        navigate={navigate}
      />
    );
  }

  const { institution, role } = session;
  const pages = modules[role];

  function content() {
    if (active === "User Management" && role === "Admin") {
  return <UserManagement />;}
  if (active === "Platform Monitoring" && role === "Admin") {
  return <PlatformMonitoring />;
}
if (active === "Impact Analytics" && role === "Admin") {
  return <ImpactAnalytics />;
}
if (active === "Forecast Performance" && role === "Admin") {
  return <ForecastPerformance />;
}
if (active === "Audit Logs" && role === "Admin") {
  return <AuditLogs />;
}

    if (active === "Dashboard" && role !== "Admin") {
      return (
        <DashboardOverview
          institution={institution}
          role={role}
          modules={pages}
          setActive={setActive}
        />
      );
    }

if (active === "Dashboard" && role === "Admin") {
  return (
    <AdminDashboard
      modules={pages}
      setActive={setActive}
    />
  );
}
    if (active === "Meal Records") return <MealRecords />;
    if (active === "Forecasting") return <Forecasting />;
if (active === "Surplus Listings") {
  return <SurplusListings role={role} />;
}
   
  if (active === "Expiry Tracking") return <RetailExpiryTracking />;

  if (active === "Marketplace") {
  return (
    <Redistribution
      view="marketplace"
      institution={institution}
    />
  );
}

if (active === "Claims") {
  return (
    <Redistribution
      view="claims"
      institution={institution}
    />
  );
}

if (active === "Collections") {
  return (
    <Redistribution
      view="collections"
      institution={institution}
    />
  );
}

    return (
      <section className="fw-card">
        <h2>{active}</h2>
        <p>This module is being prepared for your workspace.</p>
      </section>
    );
  }

  return (
    <div className="fw-workspace">
      <aside className={`fw-sidebar ${menu ? "fw-sidebar-open" : ""}`}>
       <div className="fw-brand">
  <span className="fw-logo">
    <Sprout size={25} />
  </span>
  <span className="fw-brand-text">FoodWise</span>
</div>

        <small>{role.toUpperCase()} WORKSPACE</small>

        {pages.map(page => {
          const Icon = icons[page] || LayoutDashboard;
          return (
            <button
              key={page}
              className={`fw-nav ${active === page ? "fw-nav-active" : ""}`}
              onClick={() => {
                setActive(page);
                setMenu(false);
              }}
            >
              <Icon size={19} /> {page}
            </button>
          );
        })}

        <button className="fw-nav" onClick={logout}>
          <LogOut size={19} /> Log out
        </button>
      </aside>

      <main className="fw-work-main">
        <header className="fw-work-header">
          <button
            className="fw-menu"
            onClick={() => setMenu(!menu)}
            aria-label="Toggle workspace menu"
          >
            {menu ? <X size={23} /> : <Menu size={23} />}
          </button>
          <strong>{active}</strong>

<span>{institution.institutionName}</span>
        </header>
        {content()}
      </main>
    </div>
  );
}