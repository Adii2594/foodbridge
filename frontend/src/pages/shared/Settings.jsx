import { useState } from "react";
import { KeyRound } from "lucide-react";
import Alert from "../../components/Alert";
import Field from "../../components/Field";
import PasswordInput from "../../components/PasswordInput";
import { authService } from "../../services";
import { getErrorMessage } from "../../services/api";
import { passwordIssue } from "../../utils/constants";

export default function Settings() {
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState({ tone: "", text: "" });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!f.current) next.current = "Enter your current password.";
    const issue = passwordIssue(f.next);
    if (issue) next.next = issue;
    if (f.confirm !== f.next) next.confirm = "Passwords don't match.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try { await authService.changePassword(f.current, f.next); setF({ current: "", next: "", confirm: "" }); setMsg({ tone: "success", text: "Password changed." }); }
    catch (err) { setMsg({ tone: "error", text: getErrorMessage(err) }); }
    finally { setSaving(false); }
  }

  return (
    <>
      <header className="page-head"><div><h1>Settings</h1><p className="muted">Account security.</p></div></header>
      <form onSubmit={submit} noValidate className="card form form--wide">
        <h2><KeyRound size={20} className="inline-icon" /> Change password</h2>
        {msg.text && <Alert tone={msg.tone}>{msg.text}</Alert>}
        <Field label="Current password" htmlFor="s-cur" error={errors.current}><PasswordInput id="s-cur" autoComplete="current-password" value={f.current} onChange={set("current")} /></Field>
        <Field label="New password" htmlFor="s-new" error={errors.next}><PasswordInput id="s-new" autoComplete="new-password" value={f.next} onChange={set("next")} /></Field>
        <Field label="Confirm new password" htmlFor="s-conf" error={errors.confirm}><PasswordInput id="s-conf" autoComplete="new-password" value={f.confirm} onChange={set("confirm")} /></Field>
        <div className="form__actions"><button className="btn btn--primary" disabled={saving}>{saving ? "Saving…" : "Update password"}</button></div>
      </form>
    </>
  );
}
