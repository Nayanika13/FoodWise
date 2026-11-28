import "./LandingScreen.css";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  HandHeart,
  Leaf,
  PackageCheck,
  Store,
  Utensils
} from "lucide-react";

export default function LandingScreen({ navigate }) {
  return (
    <main className="fw-landing">
      <header className="fw-topbar">
        <div className="fw-brand">
          <span className="fw-brand-icon">
            <Leaf size={25} />
          </span>
          <span>
            FoodWise
            <small>FOOD INTELLIGENCE</small>
          </span>
        </div>

        <div className="fw-top-actions">
          <button
            className="fw-login"
            onClick={() => navigate("Login")}
          >
            Log in
          </button>
          <button
            className="fw-signup"
            onClick={() => navigate("Register")}
          >
            Sign up <ArrowUpRight size={17} />
          </button>
        </div>
      </header>

      <section className="fw-hero">
        <div className="fw-hero-copy">
          <div className="fw-eyebrow">
            <span /> SMARTER FOOD MANAGEMENT
          </div>

          <h1>
            Less waste.
            <br />
            <em>More impact.</em>
          </h1>

          <p>
            FoodWise connects food providers, retailers and NGOs
            through intelligent forecasting, surplus management
            and food redistribution.
          </p>

          <button
            className="fw-primary"
            onClick={() => navigate("Register")}
          >
            Get started <ArrowRight size={19} />
          </button>

          <div className="fw-hero-note">
            Built for providers, retailers and NGOs
          </div>
        </div>

        <div className="fw-visual">
          <div className="fw-visual-heading">
            <span>THE FOODWISE ECOSYSTEM</span>
            <Leaf size={22} />
          </div>

          <div className="fw-visual-main">
            <div className="fw-visual-orbit">
              <div className="fw-orbit-center">
                <Leaf size={34} />
              </div>
            </div>
            <h2>One connected platform</h2>
            <p>Prevent surplus. Recover food. Measure impact.</p>
          </div>

          <div className="fw-visual-stats">
            <div>
              <Utensils size={20} />
              <span>Providers</span>
            </div>
            <div>
              <Store size={20} />
              <span>Retailers</span>
            </div>
            <div>
              <HandHeart size={20} />
              <span>NGOs</span>
            </div>
          </div>
        </div>
      </section>

      <section className="fw-workflow">
        <div className="fw-section-label">HOW IT WORKS</div>
        <h2>From surplus to sustainable impact</h2>

        <div className="fw-workflow-grid">
          <article className="fw-feature">
            <BrainCircuit size={25} />
            <h3>01 · Forecast</h3>
            <p>Anticipate demand and reduce avoidable food waste.</p>
          </article>

          <article className="fw-feature">
            <PackageCheck size={25} />
            <h3>02 · Redistribute</h3>
            <p>Connect available surplus with organizations that need it.</p>
          </article>

          <article className="fw-feature">
            <BarChart3 size={25} />
            <h3>03 · Measure</h3>
            <p>Track food recovery and the impact of every contribution.</p>
          </article>
        </div>
      </section>

      <footer className="fw-footer">
        FoodWise · Smarter food, stronger communities
      </footer>
    </main>
  );
}