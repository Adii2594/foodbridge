import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Pencil } from "lucide-react";
import Alert from "../../components/Alert";
import DocLink from "../../components/DocLink";
import Field from "../../components/Field";
import ReliabilityCard from "../../components/ReliabilityCard";
import StatusBadge from "../../components/StatusBadge";
import VerificationPanel from "../../components/VerificationPanel";
import useAsync from "../../hooks/useAsync";
import { useAuth } from "../../context/AuthContext";
import { authService, feedbackService } from "../../services";
import { getErrorMessage } from "../../services/api";
import { DONOR_TYPES, INDIAN_STATES, labelOf } from "../../utils/constants";
import { formatDate, initials } from "../../utils/format";

const DONOR_FIELDS = [["businessName", "Business name"], ["ownerName", "Owner / manager"], ["businessAddress", "Business address"], ["businessContact", "Business contact"],
  ["state", "State"], ["city", "City"], ["address", "Address"], ["pinCode", "PIN code"], ["preferences", "Donation preferences"]];
const NGO_FIELDS = [["contactNumber", "Contact number"], ["repName", "Representative"], ["repDesignation", "Designation"], ["repMobile", "Representative mobile"],
  ["state", "State"], ["city", "City"], ["address", "Address"], ["pinCode", "PIN code"], ["description", "Description"], ["areasServed", "Areas served"], ["capacity", "Distribution capacity"]];
const LOCKED = { donor: [["fssaiNumber", "FSSAI number"]], ngo: [["orgName", "Organization"], ["registrationNumber", "Registration number"], ["orgType", "Organization type"]] };

export default function Profile() {
  const { user, refresh } = useAuth();
  const location = useLocation();
  const feedback = useAsync(feedbackService.list);
  const fields = user.role === "donor" ? DONOR_FIELDS : NGO_FIELDS;
  const profile = user.profile || {};
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState({ tone: "", text: location.state?.notice || "" });
  const [saving, setSaving] = useState(false);

  const start = () => { setForm({ ...Object.fromEntries(fields.map(([k]) => [k, profile[k] || ""])), ...(user.role === "donor" ? { mobile: user.phone || "" } : {}) }); setEditing(true); setMsg({ tone: "", text: "" }); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try { await authService.updateProfile(form); await refresh(); setEditing(false); setMsg({ tone: "success", text: "Profile updated." }); }
    catch (err) { setMsg({ tone: "error", text: getErrorMessage(err) }); }
    finally { setSaving(false); }
  }

  const view = [...(user.role === "donor" ? [["Mobile", user.phone], ["Donor type", labelOf(DONOR_TYPES, profile.donorType)]] : []), ...LOCKED[user.role], ...fields];

  return (
    <>
      <header className="page-head"><div><h1>My profile</h1><p className="muted">Member since {formatDate(user.createdAt)}</p></div>
        {!editing && <button className="btn btn--ghost" onClick={start}><Pencil size={16} /> Edit details</button>}</header>
      {msg.text && <Alert tone={msg.tone || "info"} className="mb">{msg.text}</Alert>}

      <section className="card profile">
        <span className="avatar">{initials(user.name)}</span>
        <div><h2>{user.organization || user.name}</h2><p className="muted">{user.name} · {user.email}</p><StatusBadge status={user.accountStatus} /></div>
        {editing ? (
          <form onSubmit={save} className="form profile__details">
            {user.role === "donor" && <Field label="Mobile" htmlFor="p-mobile"><input id="p-mobile" value={form.mobile} onChange={set("mobile")} /></Field>}
            {fields.map(([k, label]) => (
              <Field key={k} label={label} htmlFor={`p-${k}`}>
                {k === "state" ? <select id="p-state" value={form.state} onChange={set("state")}><option value="">Select</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select>
                  : ["preferences", "description", "areasServed"].includes(k) ? <textarea id={`p-${k}`} rows={3} value={form[k]} onChange={set(k)} /> : <input id={`p-${k}`} value={form[k]} onChange={set(k)} />}
              </Field>
            ))}
            <p className="muted">Your registration details can't be edited here. Contact an administrator to change them.</p>
            <div className="form__actions"><button type="button" className="btn btn--ghost" onClick={() => setEditing(false)}>Cancel</button><button className="btn btn--primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div>
          </form>
        ) : (
          <dl className="details profile__details">{view.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || <span className="muted">Not provided</span>}</dd></div>)}</dl>
        )}
      </section>

      {user.needsVerification && <div className="mt"><VerificationPanel /></div>}

      {(user.documents || []).length > 0 && (
        <section className="card mt"><h2>My documents</h2><div className="doc-list">{user.documents.map((d) => <DocLink key={d.id} doc={d} />)}</div></section>
      )}

      {user.role === "donor" && <div className="mt"><ReliabilityCard data={user.reliability} /></div>}

      {user.role === "donor" && feedback.data?.length > 0 && (
        <section className="card mt"><h2>Feedback from NGOs</h2>
          <ul className="rows">{feedback.data.map((f) => (
            <li key={f.id}><div><strong>{f.foodType} · {f.ngoName}</strong><span>Overall {f.overall}/5 · food {f.foodCondition} · packaging {f.packagingQuality} · quantity {f.quantityAccuracy} · communication {f.donorCommunication}{f.comments ? ` · “${f.comments}”` : ""}</span></div></li>
          ))}</ul>
        </section>
      )}
    </>
  );
}
