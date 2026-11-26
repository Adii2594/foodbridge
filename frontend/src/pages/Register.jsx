import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Building2, UserPlus, Utensils } from "lucide-react";
import AuthShell from "../components/AuthShell";
import Field from "../components/Field";
import PasswordInput from "../components/PasswordInput";
import Alert from "../components/Alert";
import { homePathFor, useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import { isEmail } from "../utils/format";

const ROLES = [
  { value: "donor", label: "Food donor", hint: "Restaurant, hotel or individual", icon: Utensils },
  { value: "ngo", label: "NGO", hint: "Collect and distribute food", icon: Building2 },
];

export default function Register() {
  const { user, register } = useAuth();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    role: params.get("role") === "ngo" ? "ngo" : "donor",
    name: "", email: "", organization: "", registrationNo: "", phone: "", address: "", password: "", confirm: "",
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={homePathFor(user)} replace />;

  const isNgo = form.role === "ngo";
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = "Enter your full name.";
    if (!isEmail(form.email.trim())) e.email = "Enter a valid email address.";
    if (isNgo && !form.organization.trim()) e.organization = "Enter your NGO's name.";
    if (isNgo && !form.registrationNo.trim()) e.registrationNo = "Admins need your registration number to verify you.";
    if (form.password.length < 6) e.password = "Use at least 6 characters.";
    if (form.confirm !== form.password) e.confirm = "Passwords don't match.";
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    setApiError("");
    try {
      await register({
        role: form.role,
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        organization: form.organization.trim() || undefined,
        registrationNo: isNgo ? form.registrationNo.trim() : undefined,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
      });
    } catch (err) {
      setApiError(getErrorMessage(err, "Registration failed. Please try again."));
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Create your account" subtitle="Choose how you'll use FoodBridge.">
      {apiError && <Alert tone="error">{apiError}</Alert>}
      <form onSubmit={submit} noValidate className="form">
        <div className="role-pick" role="radiogroup" aria-label="Account type">
          {ROLES.map(({ value, label, hint, icon: Icon }) => (
            <button type="button" key={value} role="radio" aria-checked={form.role === value}
              className={form.role === value ? "is-active" : ""} onClick={() => setForm({ ...form, role: value })}>
              <Icon size={20} /><strong>{label}</strong><span>{hint}</span>
            </button>
          ))}
        </div>

        <Field label="Full name" htmlFor="name" error={errors.name}>
          <input id="name" autoComplete="name" value={form.name} onChange={set("name")} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} />
        </Field>
        <Field label={isNgo ? "NGO name" : "Restaurant or business name (optional)"} htmlFor="org" error={errors.organization}>
          <input id="org" value={form.organization} onChange={set("organization")} />
        </Field>
        {isNgo && (
          <Field label="Registration number" htmlFor="reg" error={errors.registrationNo}>
            <input id="reg" value={form.registrationNo} onChange={set("registrationNo")} />
          </Field>
        )}
        <div className="form__row">
          <Field label="Phone (optional)" htmlFor="phone"><input id="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} /></Field>
          <Field label="Address (optional)" htmlFor="address"><input id="address" autoComplete="street-address" value={form.address} onChange={set("address")} /></Field>
        </div>
        <div className="form__row">
          <Field label="Password" htmlFor="password" error={errors.password}>
            <PasswordInput id="password" autoComplete="new-password" value={form.password} onChange={set("password")} />
          </Field>
          <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}>
            <PasswordInput id="confirm" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
          </Field>
        </div>
        {isNgo && <Alert tone="info">NGO accounts can browse food right away. Requests unlock after an admin verifies your registration.</Alert>}
        <button className="btn btn--primary btn--block" disabled={loading}>
          {loading ? <span className="spinner spinner--sm" /> : <UserPlus size={18} />} {loading ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="auth__alt">Already registered? <Link to="/login">Log in</Link></p>
    </AuthShell>
  );
}
