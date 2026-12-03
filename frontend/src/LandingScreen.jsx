
import "./LandingScreen.css";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  HandHeart,
  Sprout,
  Leaf,
  PackageCheck,
  Store,
  Utensils,
  Recycle,
  HeartHandshake,
  Sparkles,
  CheckCircle2
} from "lucide-react";

export default function LandingScreen({ navigate }) {
  return (
    <main className="fw-landing">
      <header className="fw-topbar">
        <a className="fw-brand" href="#home" aria-label="FoodWise home">
          <span className="fw-brand-icon">
            <Leaf size={24} />
          </span>
          <span>
            FoodWise
            <small>FOOD INTELLIGENCE</small>
          </span>
        </a>

        <nav className="fw-nav-links" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#our-impact">Our mission</a>
        </nav>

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
            Get started <ArrowUpRight size={17} />
          </button>
        </div>
      </header>

     
<section className="fw-hero" id="home">
  <div className="fw-hero-panel fw-hero-left">
    <div className="fw-panel-eyebrow">
      <Sparkles size={15} />
      SMARTER FOOD ECOSYSTEM
    </div>

    <div className="fw-left-content">
      <h1>
        Food saved.
        <br />
        <em>Impact</em>
        <br />
        <em>multiplied.</em>
      </h1>

      <p>
        Forecast, manage and redistribute surplus food
        across providers, retailers and NGOs.
      </p>

      <button
        className="fw-panel-cta"
        onClick={() => navigate("Register")}
      >
        Explore your workspace <ArrowRight size={19} />
      </button>
    </div>

    <div className="fw-panel-footer">
      <span><Leaf size={16} /> FOODWISE</span>
      <span>LESS WASTE. MORE IMPACT.</span>
    </div>
  </div>

  <div className="fw-hero-panel fw-hero-right">
    <div className="fw-right-heading">
      <div className="fw-right-brand">
        <span><Sprout size={22} /></span>
        <div>
          <small>THE FOODWISE LOOP</small>
          <h2>From surplus to impact</h2>
        </div>
      </div>
    </div>

    <div className="fw-workflow-tabs">
      <span className="active"><BarChart3 size={15} /> Forecast</span>
      <span><PackageCheck size={15} /> List</span>
      <span><Recycle size={15} /> Redistribute</span>
    </div>

    <div className="fw-process-card">
      <div className="fw-process-icon">
        <BrainCircuit size={23} />
      </div>
      <div className="fw-process-content">
        <small>PREVENT</small>
        <h3>Anticipate surplus</h3>
        <p>
          Identify potential excess food before it becomes waste.
        </p>
        <span className="fw-process-tag">DEMAND INTELLIGENCE</span>
      </div>
    </div>

    <div className="fw-process-bottom">
      <span><CheckCircle2 size={16} /> A connected food ecosystem</span>
      <span>01 / 03</span>
    </div>
  </div>
</section>


      <section className="fw-trust-strip">
        <span>ONE PLATFORM</span>
        <div />
        <span>THREE CONNECTED PARTNERS</span>
        <div />
        <span>ONE SHARED PURPOSE</span>
      </section>

      <section className="fw-workflow" id="how-it-works">
        <div className="fw-section-heading">
          <div>
            <div className="fw-section-label">HOW FOODWISE WORKS</div>
            <h2>
              Better decisions.
              <br />
              <em>Better outcomes.</em>
            </h2>
          </div>
          <p>
            Food waste is not just a disposal problem.
            It's an opportunity to make our food systems
            work better for everyone.
          </p>
        </div>

        <div className="fw-workflow-grid">
          <article className="fw-feature">
            <div className="fw-feature-top">
              <span>01</span>
              <BrainCircuit size={25} />
            </div>
            <h3>Predict</h3>
            <p>
              Use intelligent demand forecasting to help
              food providers plan better and prevent
              avoidable surplus.
            </p>
            <span className="fw-feature-tag">PREVENT WASTE</span>
          </article>

          <article className="fw-feature fw-feature-highlight">
            <div className="fw-feature-top">
              <span>02</span>
              <PackageCheck size={25} />
            </div>
            <h3>Rescue</h3>
            <p>
              Connect available surplus and near-expiry
              food with organizations that can put it
              to good use.
            </p>
            <span className="fw-feature-tag">REDISTRIBUTE FOOD</span>
          </article>

          <article className="fw-feature">
            <div className="fw-feature-top">
              <span>03</span>
              <BarChart3 size={25} />
            </div>
            <h3>Measure</h3>
            <p>
              Track collected food and understand the
              real outcomes of your contributions
              through impact analytics.
            </p>
            <span className="fw-feature-tag">CREATE IMPACT</span>
          </article>
        </div>
      </section>

      <section className="fw-partners">
        <div className="fw-section-heading">
          <div>
            <div className="fw-section-label">BUILT FOR COLLABORATION</div>
            <h2>
              Everyone has a role
              <br />
              in <em>making food count.</em>
            </h2>
          </div>
          <p>
            A shared platform where food providers,
            retail partners and community organizations
            can work together.
          </p>
        </div>

        <div className="fw-partner-grid">
          <article className="fw-partner-card">
            <div className="fw-partner-icon">
              <Utensils size={25} />
            </div>
            <span className="fw-partner-number">01 / PROVIDERS</span>
            <h3>Food Providers</h3>
            <p>
              Manage food availability, anticipate demand
              and make surplus visible before it goes to waste.
            </p>
            <button onClick={() => navigate("Register")}>
              Join as a provider <ArrowUpRight size={17} />
            </button>
          </article>

          <article className="fw-partner-card">
            <div className="fw-partner-icon">
              <Store size={25} />
            </div>
            <span className="fw-partner-number">02 / RETAIL</span>
            <h3>Retail Partners</h3>
            <p>
              Give near-expiry inventory another chance
              through accessible surplus listings.
            </p>
            <button onClick={() => navigate("Register")}>
              Join as a retailer <ArrowUpRight size={17} />
            </button>
          </article>

          <article className="fw-partner-card">
            <div className="fw-partner-icon">
              <HandHeart size={25} />
            </div>
            <span className="fw-partner-number">03 / COMMUNITY</span>
            <h3>NGO Partners</h3>
            <p>
              Discover available food, reserve suitable
              listings and coordinate collection.
            </p>
            <button onClick={() => navigate("Register")}>
              Join as an NGO <ArrowUpRight size={17} />
            </button>
          </article>
        </div>
      </section>

      <section className="fw-impact" id="our-impact">
        <div className="fw-impact-decoration">
          <Leaf size={150} />
        </div>

        <div className="fw-impact-content">
          <div className="fw-section-label">WHY FOODWISE EXISTS</div>
          <h2>
            Food should nourish
            <br />
            people, <em>not landfills.</em>
          </h2>
          <p>
            We believe a better food system begins with
            smarter planning and stronger connections.
            By helping organizations prevent surplus
            and redirect available food, FoodWise turns
            coordination into meaningful action.
          </p>

          <div className="fw-impact-points">
            <span><CheckCircle2 size={17} /> Prevent avoidable food waste</span>
            <span><CheckCircle2 size={17} /> Make surplus easier to discover</span>
            <span><CheckCircle2 size={17} /> Support stronger communities</span>
          </div>
        </div>

        <div className="fw-impact-side">
          <div className="fw-impact-symbol">
            <HeartHandshake size={48} />
          </div>
          <span>ONE CONNECTED ECOSYSTEM</span>
          <strong>Good food.<br />Greater purpose.</strong>
          <p>Technology that helps good intentions become coordinated action.</p>
        </div>
      </section>

      <section className="fw-final-cta">
        <div className="fw-cta-sparkle">
          <Sparkles size={23} />
        </div>
        <div className="fw-section-label">BE PART OF THE CHANGE</div>
        <h2>
          Let's make every
          <br />
          <em>meal count.</em>
        </h2>
        <p>
          Join a growing food ecosystem built around
          smarter decisions, shared responsibility
          and a more sustainable future.
        </p>
        <button
          className="fw-primary"
          onClick={() => navigate("Register")}
        >
          Get started with FoodWise <ArrowRight size={19} />
        </button>
      </section>

      <footer className="fw-footer">
        <div className="fw-footer-brand">
          <span className="fw-brand-icon">
            <Leaf size={21} />
          </span>
          <strong>FoodWise</strong>
        </div>
        <span>Smarter food. Stronger communities.</span>
        <span>Made with purpose <Leaf size={14} /></span>
      </footer>
    </main>
  );
}
