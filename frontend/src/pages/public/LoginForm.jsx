import { useState } from "react";
import { LogIn } from "lucide-react";
import Alert from "../../components/Alert";
import Field from "../../components/Field";
import PasswordInput from "../../components/PasswordInput";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";
import { isEmail } from "../../utils/format";

export default function LoginForm({ onRegister }) {
  const { login, sessionExpired } = useAuth();
  const [f, setF] = useState({ email: "", password: "", remember: true });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!isEmail(f.email.trim())) next.email = "Enter a valid email address.";
    if (!f.password) next.password = "Enter your password.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setLoading(true);
    setApiError("");
    try { await login(f.email.trim(), f.password, f.remember); } // the SignIn page redirects by role once the user is set
    catch (err) { setApiError(getErrorMessage(err, "Login failed. Please try again.")); setLoading(false); }
  }

  return (
    <>
      {sessionExpired && <Alert tone="warning">Your session expired. Please sign in again.</Alert>}
      {apiError && <Alert tone="error">{apiError}</Alert>}
      <form onSubmit={submit} noValidate className="form">
        <Field label="Email" htmlFor="email" error={errors.email}><input id="email" type="email" autoComplete="email" value={f.email} onChange={set("email")} /></Field>
        <Field label="Password" htmlFor="password" error={errors.password}><PasswordInput id="password" autoComplete="current-password" value={f.password} onChange={set("password")} /></Field>
        <div className="form__split">
          <label className="check"><input type="checkbox" checked={f.remember} onChange={set("remember")} /> Remember me</label>
          <button type="button" className="link-btn" onClick={() => setShowForgot(!showForgot)}>Forgot password?</button>
        </div>
        {showForgot && <Alert tone="info">Password reset by email isn't set up yet. Contact the FoodBridge administrator through the Contact Us page and they can help you regain access. Once signed in, you can change your password under Settings.</Alert>}
        <button className="btn btn--primary btn--block" disabled={loading}>{loading ? <span className="spinner spinner--sm" /> : <LogIn size={18} />} {loading ? "Signing in…" : "Sign In"}</button>
      </form>
      <p className="auth__alt">New to FoodBridge? <button type="button" className="link-btn" onClick={onRegister}>Create an account</button></p>
    </>
  );
}
