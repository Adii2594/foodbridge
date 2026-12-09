import { useState } from "react";
import { ClipboardCheck, MessageSquareHeart, Truck } from "lucide-react";
import Alert from "../../components/Alert";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import Field from "../../components/Field";
import { CardSkeletons } from "../../components/Loading";
import Modal from "../../components/Modal";
import RequestTrack from "../../components/RequestTrack";
import Stars from "../../components/Stars";
import StatusBadge from "../../components/StatusBadge";
import useAsync from "../../hooks/useAsync";
import { feedbackService, requestService } from "../../services";
import { getErrorMessage } from "../../services/api";
import { CONDITIONS } from "../../utils/constants";
import { formatDateTime, formatQty, toIso, toLocalInputValue } from "../../utils/format";

const TRACKED = ["accepted", "ready_for_pickup", "collected", "completed"];

export default function Handovers() {
  const { data, loading, error, reload } = useAsync(requestService.list);
  const [inspecting, setInspecting] = useState(null);
  const [rating, setRating] = useState(null);
  const [notice, setNotice] = useState("");
  const items = (data || []).filter((r) => TRACKED.includes(r.status) || (r.handover && r.status === "rejected"));
  const done = (msg) => { setInspecting(null); setRating(null); setNotice(msg); reload(); };

  return (
    <>
      <header className="page-head"><div><h1>Food handover and tracking</h1><p className="muted">Collect accepted food, inspect it on the spot, then share feedback.</p></div></header>
      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      {loading ? <CardSkeletons count={2} /> : error ? <ErrorState message={error} onRetry={reload} /> : items.length === 0 ? (
        <EmptyState icon={Truck} title="No active handovers" text="Once a donor accepts your request it appears here." />
      ) : (
        <div className="stack">{items.map((r) => (
          <article key={r.id} className="card request">
            <div className="request__main">
              <div className="request__head"><h3>{r.foodType}: {formatQty(r.quantity)} {r.unit}</h3><StatusBadge status={r.status} /></div>
              <p className="muted">{r.donorName} · use by {formatDateTime(r.useBy)}</p>
              {r.status !== "rejected" && <p><strong>Pickup:</strong> {r.pickupAddress}{r.contact?.phone ? ` · call ${r.contact.name} on ${r.contact.phone}` : ""}</p>}
              <RequestTrack status={r.status} />
              {r.status === "accepted" && <p className="muted">Waiting for the donor to mark the food ready for pickup.</p>}
              {r.handover && <p className="muted">Your inspection: packaging {r.handover.packagingCondition}, appearance {r.handover.appearanceCondition}, storage/transport {r.handover.storageTransportCondition}, label {r.handover.labelInfoPresent ? "present" : "missing"}. {r.handover.decision === "rejected" ? `Rejected: ${r.handover.rejectionReason}` : "Accepted."}</p>}
            </div>
            <div className="request__actions">
              {r.status === "ready_for_pickup" && <button className="btn btn--primary btn--sm" onClick={() => setInspecting(r)}><ClipboardCheck size={15} /> Inspect and record</button>}
              {r.status === "completed" && !r.feedbackGiven && <button className="btn btn--accent btn--sm" onClick={() => setRating(r)}><MessageSquareHeart size={15} /> Give feedback</button>}
              {r.status === "completed" && r.feedbackGiven && <span className="badge badge--green">Feedback sent</span>}
            </div>
          </article>
        ))}</div>
      )}
      {inspecting && <InspectionModal r={inspecting} onClose={() => setInspecting(null)} onDone={done} />}
      {rating && <FeedbackModal r={rating} onClose={() => setRating(null)} onDone={done} />}
    </>
  );
}

function CondSelect({ id, label, value, onChange }) {
  return <Field label={label} htmlFor={id}><select id={id} value={value} onChange={(e) => onChange(e.target.value)}>{CONDITIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>;
}

function InspectionModal({ r, onClose, onDone }) {
  const [f, setF] = useState({ packagingCondition: "good", appearanceCondition: "good", storageTransportCondition: "good", labelInfoPresent: true, decision: "accepted", rejectionReason: "", remarks: "", pickupAt: toLocalInputValue() });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const unsafe = [f.packagingCondition, f.appearanceCondition, f.storageTransportCondition].includes("poor") || !f.labelInfoPresent;

  async function submit() {
    setSaving(true); setError("");
    try { await requestService.inspect(r.id, { ...f, pickupAt: toIso(f.pickupAt) }); onDone(f.decision === "accepted" ? "Food accepted and recorded as collected." : "Food rejected. The donor and admin were notified."); }
    catch (e) { setError(getErrorMessage(e)); setSaving(false); }
  }

  return (
    <Modal title="Pickup inspection" onClose={onClose}>
      <div className="form">
        <p className="muted">Inspect the food in person before accepting it. Reject anything that looks, smells or feels unsafe, or isn't properly packed and labelled.</p>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="form__row"><CondSelect id="i-pack" label="Packaging condition" value={f.packagingCondition} onChange={set("packagingCondition")} /><CondSelect id="i-app" label="Food appearance and condition" value={f.appearanceCondition} onChange={set("appearanceCondition")} /></div>
        <CondSelect id="i-stor" label="Storage and transport condition" value={f.storageTransportCondition} onChange={set("storageTransportCondition")} />
        <label className="check"><input type="checkbox" checked={f.labelInfoPresent} onChange={(e) => set("labelInfoPresent")(e.target.checked)} /> Label shows preparation time, use-by, veg/non-veg and allergens</label>
        <Field label="Pickup date and time" htmlFor="i-at"><input id="i-at" type="datetime-local" value={f.pickupAt} onChange={(e) => set("pickupAt")(e.target.value)} /></Field>
        <Field label="Decision" htmlFor="i-dec"><select id="i-dec" value={f.decision} onChange={(e) => set("decision")(e.target.value)}><option value="accepted">Accept the food</option><option value="rejected">Reject the food</option></select></Field>
        {unsafe && f.decision === "accepted" && <Alert tone="warning">Something is marked “poor” or the label is missing. Food in this condition should be rejected.</Alert>}
        {f.decision === "rejected" && <Field label="Reason for rejection" htmlFor="i-why"><textarea id="i-why" rows={2} value={f.rejectionReason} onChange={(e) => set("rejectionReason")(e.target.value)} /></Field>}
        <Field label="Inspection remarks (optional)" htmlFor="i-rem"><textarea id="i-rem" rows={2} value={f.remarks} onChange={(e) => set("remarks")(e.target.value)} /></Field>
        <button className={`btn ${f.decision === "rejected" ? "btn--danger-solid" : "btn--primary"} btn--block`} disabled={saving} onClick={submit}>{saving ? "Saving…" : f.decision === "rejected" ? "Reject food" : "Accept and record"}</button>
      </div>
    </Modal>
  );
}

const RATINGS = [["foodCondition", "Food condition"], ["packagingQuality", "Packaging quality"], ["quantityAccuracy", "Quantity accuracy"], ["donorCommunication", "Donor communication"], ["handoverExperience", "Handover experience"], ["overall", "Overall"]];

function FeedbackModal({ r, onClose, onDone }) {
  const [f, setF] = useState({ foodCondition: 0, packagingQuality: 0, quantityAccuracy: 0, donorCommunication: 0, handoverExperience: 0, overall: 0, comments: "", reportConcern: false, concernDetails: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit() {
    if (RATINGS.some(([k]) => !f[k])) return setError("Please give every rating from 1 to 5 stars.");
    setSaving(true); setError("");
    try { await feedbackService.give(r.id, f); onDone("Thanks for your feedback."); } catch (e) { setError(getErrorMessage(e)); setSaving(false); }
  }
  return (
    <Modal title={`Feedback: ${r.foodType}`} onClose={onClose}>
      <div className="form">
        {error && <Alert tone="error">{error}</Alert>}
        {RATINGS.map(([k, label]) => <div key={k} className="rate-row"><span>{label}</span><Stars label={label} value={f[k]} onChange={(n) => setF({ ...f, [k]: n })} /></div>)}
        <Field label="Comments (optional)" htmlFor="f-com"><textarea id="f-com" rows={3} value={f.comments} onChange={(e) => setF({ ...f, comments: e.target.value })} /></Field>
        <label className="check"><input type="checkbox" checked={f.reportConcern} onChange={(e) => setF({ ...f, reportConcern: e.target.checked })} /> Report a food-quality concern to the admin</label>
        {f.reportConcern && <Field label="Describe the concern" htmlFor="f-con"><textarea id="f-con" rows={3} value={f.concernDetails} onChange={(e) => setF({ ...f, concernDetails: e.target.value })} /></Field>}
        <button className="btn btn--primary btn--block" disabled={saving} onClick={submit}>{saving ? "Sending…" : "Submit feedback"}</button>
      </div>
    </Modal>
  );
}
