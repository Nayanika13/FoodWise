
import { useState } from "react";
import { ArrowLeft, ArrowRight, Leaf, ShieldCheck, Sprout } from "lucide-react";
import "./AccessScreen.css";

const API = "http://localhost:5000/api/auth";

const initial = {
  institutionName: "",
  role: "Provider",
  institutionType: "",
  contactName: "",
  contactPhone: "",
  address: "",
  email: "",
  password: ""
};

export default function AccessScreen({ mode, navigate }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isLogin = mode === "Login";

  function update(event) {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API}/${isLogin ? "login" : "register"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to continue");
      }

      if (!data.token || !data.institution) {
        throw new Error("The server did not return a valid institution session.");
      }

      sessionStorage.setItem("foodwiseToken", data.token);
      sessionStorage.setItem(
        "foodwiseInstitution",
        JSON.stringify(data.institution)
      );

      navigate("Dashboard");
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="access-page">
      <section className="access-intro">
        <button className="access-back" onClick={() => navigate("Landing")}>
          <ArrowLeft size={17} /> Back to FoodWise
        </button>
        <div className="access-brand"><Sprout size={26} /> FoodWise</div>
        <span className="access-label">INSTITUTION ACCESS</span>
        <h1>{isLogin ? "Welcome back." : "Start your impact."}</h1>
        <p>
          Connect your institution to a smarter food recovery network.
          Your workspace is selected according to your registered role.
        </p>
      </section>

      <main className="access-panel">
        <div className="access-card">
          <div className="access-security">
            <ShieldCheck size={18} /> Secure institution access
          </div>
          <h2>{isLogin ? "Log in" : "Create your workspace"}</h2>
          <p>
            {isLogin
              ? "Enter your registered institution credentials."
              : "Select your workspace and enter institution details."}
          </p>

          <form onSubmit={submit}>
            {!isLogin && (
              <>
                <label>Workspace
                  <select name="role" value={form.role} onChange={update}>
                    <option value="Provider">Food provider</option>
                    <option value="Retailer">Retailer</option>
                    <option value="NGO">NGO</option>
                  </select>
                </label>

                <label>Institution name
                  <input name="institutionName" value={form.institutionName}
                    onChange={update} required />
                </label>

                <label>Institution type
                  <input name="institutionType" value={form.institutionType}
                    onChange={update} placeholder="College mess, supermarket, NGO..." />
                </label>

                <label>Contact name
                  <input name="contactName" value={form.contactName}
                    onChange={update} required />
                </label>

                <label>Contact phone
                  <input name="contactPhone" value={form.contactPhone}
                    onChange={update} required />
                </label>

                <label>Institution address
                  <textarea name="address" value={form.address}
                    onChange={update} required />
                </label>
              </>
            )}

            <label>Email
              <input type="email" name="email" value={form.email}
                onChange={update} required />
            </label>

            <label>Password
              <input type="password" name="password" value={form.password}
                onChange={update} required />
            </label>

            {error && <p className="access-error" role="alert">{error}</p>}

            <button className="access-submit" type="submit" disabled={loading}>
              {loading ? "Please wait..." : isLogin ? "Log in" : "Sign up"}
              <ArrowRight size={18} />
            </button>
          </form>

          <button className="access-switch"
            onClick={() => navigate(isLogin ? "Register" : "Login")}>
            {isLogin
              ? "New institution? Create an account"
              : "Already registered? Log in"}
          </button>
        </div>
      </main>
    </div>
  );
}
