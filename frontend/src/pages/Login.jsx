import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { LogIn } from "lucide-react";
import AuthShell from "../components/AuthShell";
import Field from "../components/Field";
import PasswordInput from "../components/PasswordInput";
import Alert from "../components/Alert";
import { homePathFor, useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import { isEmail } from "../utils/format";

export default function Login() {
  const { user, login, sessionExpired } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "", remember: true });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  // Once signed in (or if already signed in), go where the user was heading
  if (user) return <Navigate to={location.state?.from || homePathFor(user)} replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!isEmail(form.email.trim())) next.email = "Enter a valid email address.";
    if (!form.password) next.password = "Enter your password.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    setApiError("");
    try {
      await login(form.email.trim(), form.password, form.remember);
    } catch (err) {
      setApiError(getErrorMessage(err, "Login failed. Please try again."));
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage donations and requests.">
      {sessionExpired && <Alert tone="warning">Your session expired. Please log in again.</Alert>}
      {apiError && <Alert tone="error">{apiError}</Alert>}
      <form onSubmit={submit} noValidate className="form">
        <Field label="Email" htmlFor="email" error={errors.email}>
          <input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} placeholder="you@example.com" />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password}>
          <PasswordInput id="password" autoComplete="current-password" value={form.password} onChange={set("password")} />
        </Field>
        <label className="check"><input type="checkbox" checked={form.remember} onChange={set("remember")} /> Remember me on this device</label>
        <button className="btn btn--primary btn--block" disabled={loading}>
          {loading ? <span className="spinner spinner--sm" /> : <LogIn size={18} />} {loading ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="auth__alt">New to FoodBridge? <Link to="/register">Create an account</Link></p>
    </AuthShell>
  );
}
