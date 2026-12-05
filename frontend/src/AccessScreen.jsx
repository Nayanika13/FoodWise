import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Sprout
} from "lucide-react";
import "./AccessScreen.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/auth`;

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

const [confirmPassword, setConfirmPassword] = useState("");
const [showPassword, setShowPassword] = useState(false);
const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const isLogin = mode === "Login";
  useEffect(() => {
  if (isLogin) return;

  try {
    const savedDetails = localStorage.getItem("foodwiseSignupDetails");

    if (savedDetails) {
      const parsedDetails = JSON.parse(savedDetails);

      setForm({
        ...initial,
        ...parsedDetails,
        password: ""
      });
    }
  } catch {
    localStorage.removeItem("foodwiseSignupDetails");
  }
}, [isLogin]);

  function update(event) {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
  }
async function submit(event) {
  event.preventDefault();
  setError("");

  if (!isLogin && form.password !== confirmPassword) {
    setError("Passwords do not match. Please check both fields.");
    return;
  }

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
      if (!isLogin) {
  const reusableDetails = {
    institutionName: form.institutionName,
    role: form.role,
    institutionType: form.institutionType,
    contactName: form.contactName,
    contactPhone: form.contactPhone,
    address: form.address,
    email: form.email
  };

  localStorage.setItem(
    "foodwiseSignupDetails",
    JSON.stringify(reusableDetails)
  );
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
          <label>
  Workspace
  <select name="role" value={form.role} onChange={update}>
    <option value="Provider">Food provider</option>
    <option value="Retailer">Retailer</option>
    <option value="NGO">NGO</option>
    {isLogin && <option value="Admin">Administrator</option>}
  </select>
</label>

{!isLogin && (
  <>

                <label>Institution name
                  <input name="institutionName" value={form.institutionName}
                    onChange={update} required 
                   autoComplete="organization"
                   />
                </label>

                <label>Institution type
                 <input name="institutionType" value={form.institutionType}
  onChange={update} required
  placeholder="College mess, supermarket, NGO..." />
                </label>

                <label>Contact name
                  <input name="contactName" value={form.contactName}
                    onChange={update} required
                    autoComplete="name"
                    />
                </label>

                <label>Contact phone
                  <input name="contactPhone" value={form.contactPhone}
                    onChange={update} required 
                    autoComplete="tel"
                    />
                </label>

                <label>Institution address
                  <textarea name="address" value={form.address}
                    onChange={update} required 
                    autoComplete="street-addredd"
                    />
                </label>
              </>
            )}

            <label>Email
              <input type="email" name="email" value={form.email}
                onChange={update} required
                autoComplete="emil"
                />
            </label>

           <label>
  Password
  <div className="access-password-wrap">
    <input
      type={showPassword ? "text" : "password"}
      name="password"
      value={form.password}
      onChange={update}
      required
      autoComplete={isLogin ? "current-password" : "new-password"}
    />
    <button
      type="button"
      className="access-password-toggle"
      onClick={() => setShowPassword(previous => !previous)}
      aria-label={showPassword ? "Hide password" : "Show password"}
    >
      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
    </button>
  </div>
</label>

{!isLogin && (
  <label>
    Confirm Password
    <div className="access-password-wrap">
      <input
        type={showConfirmPassword ? "text" : "password"}
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        required
        autoComplete="new-password"
      />
      <button
        type="button"
        className="access-password-toggle"
        onClick={() => setShowConfirmPassword(previous => !previous)}
        aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
      >
        {showConfirmPassword
          ? <EyeOff size={19} />
          : <Eye size={19} />}
      </button>
    </div>
  </label>
)}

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
