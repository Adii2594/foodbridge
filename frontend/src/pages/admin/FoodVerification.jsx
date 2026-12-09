import { useState } from "react";
import { ListChecks } from "lucide-react";
import Alert from "../../components/Alert";
import Confirm from "../../components/Confirm";
import DonationInfo from "../../components/DonationInfo";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { CardSkeletons } from "../../components/Loading";
import Modal from "../../components/Modal";
import StatusBadge from "../../components/StatusBadge";
import useAsync from "../../hooks/useAsync";
import { donationService } from "../../services";
import { getErrorMessage } from "../../services/api";
import { formatDateTime, formatQty } from "../../utils/format";

const QUEUES = { review: ["Awaiting review", "submitted,pending_review"], attention: ["On hold / needs info", "on_hold,needs_info"], release: ["Approved, to release", "approved"] };
const CHECKS = [["preparationInfo", "Preparation information is complete and plausible"], ["storageTemperature", "Storage method and temperature are acceptable"], ["packaging", "Packaging condition is suitable"],
  ["labels", "Labelling information (prep time, use-by, veg/non-veg) is present"], ["allergens", "Allergen information is stated"], ["useBy", "Use-by time is reasonable for this food"], ["completeness", "The submission is complete"]];

export default function FoodVerification() {
  const [queue, setQueue] = useState("review");
  const { data, loading, error, reload } = useAsync(() => donationService.adminList({ status: QUEUES[queue][1] }), [queue]);
  const [open, setOpen] = useState(null);
  const [notice, setNotice] = useState("");

  async function openReview(d) {
    if (d.status === "submitted") await donationService.startReview(d.id).catch(() => {});
    setOpen(d);
  }

  return (
    <>
      <header className="page-head"><div><h1>Food donation verification</h1><p className="muted">Stage 2 screening. Approval supports handling decisions; it does not certify the food as safe.</p></div></header>
      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      <div className="tabs" role="tablist">{Object.entries(QUEUES).map(([k, [l]]) => <button key={k} role="tab" aria-selected={queue === k} className={queue === k ? "is-active" : ""} onClick={() => setQueue(k)}>{l}</button>)}</div>
      {loading ? <CardSkeletons count={3} /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? <EmptyState icon={ListChecks} title="Queue is clear" text="Nothing needs your attention here." /> : (
        <div className="stack">{data.map((d) => (
          <article key={d.id} className="card request">
            <div className="request__main">
              <div className="request__head"><h3>{d.foodType}</h3><StatusBadge status={d.status} /></div>
              <p className="muted">{d.donorName} · {formatQty(d.quantity)} {d.unit} · submitted {formatDateTime(d.submittedAt)} · use by {formatDateTime(d.expiresAt)}</p>
              <p className="muted">Donor verification: <StatusBadge status={d.donorVerification} /> {d.donorScore && `· reliability ${d.donorScore.score}/100`}</p>
            </div>
            <div className="request__actions"><button className="btn btn--primary btn--sm" onClick={() => openReview(d)}>{d.status === "approved" ? "Open" : "Review"}</button></div>
          </article>
        ))}</div>
      )}
      {open && <ReviewModal d={open} onClose={() => setOpen(null)} onDone={(m) => { setOpen(null); setNotice(m); reload(); }} />}
    </>
  );
}

function ReviewModal({ d, onClose, onDone }) {
  const { data: detail } = useAsync(() => donationService.get(d.id), [d.id]);
  const [checks, setChecks] = useState({});
  const [notes, setNotes] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState("");
  const verbs = { approve: "Approve for further handling", reject: "Reject", needs_info: "Request more information", hold: "Put on hold" };
  const gaps = d.safetyGaps || [];

  async function release() {
    try { await donationService.release(d.id); onDone("Released to verified NGOs."); } catch (e) { setError(getErrorMessage(e)); }
  }

  return (
    <Modal title={`Review: ${d.foodType}`} onClose={onClose}>
      <div className="form">
        <Alert tone="warning">This is a screening decision made on submitted information. It doesn't certify the food as safe, and the NGO will still inspect it at pickup.</Alert>
        {error && <Alert tone="error">{error}</Alert>}
        {gaps.length > 0 && <Alert tone="error"><strong>Problems found:</strong> {gaps.join("; ")}.</Alert>}
        <DonationInfo d={d} />
        {detail?.reviews?.length > 0 && <details><summary>Earlier decisions ({detail.reviews.length})</summary><ul className="rows">{detail.reviews.map((r) => <li key={r.id}><div><strong>{formatDateTime(r.createdAt)}</strong><span>{r.notes || "No notes"}</span></div><StatusBadge status={r.decision} /></li>)}</ul></details>}

        {d.status === "approved" ? (
          <button className="btn btn--primary btn--block" onClick={release}>Release to verified NGOs</button>
        ) : (
          <>
            <fieldset className="fs"><legend>Review checklist (tick only what you have verified)</legend>
              {CHECKS.map(([k, label]) => <label key={k} className="check"><input type="checkbox" checked={!!checks[k]} onChange={(e) => setChecks({ ...checks, [k]: e.target.checked })} /> {label}</label>)}</fieldset>
            <div className="field"><label htmlFor="rv-notes">Notes for the donor (required unless approving)</label><textarea id="rv-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
            <div className="form__actions">
              <button className="btn btn--ghost btn--danger" onClick={() => setConfirm("reject")}>Reject</button>
              <button className="btn btn--ghost" onClick={() => setConfirm("hold")}>Put on hold</button>
              <button className="btn btn--ghost" onClick={() => setConfirm("needs_info")}>Request information</button>
              <button className="btn btn--primary" onClick={() => setConfirm("approve")}>Approve</button>
            </div>
          </>
        )}
      </div>
      {confirm && <Confirm title={`${verbs[confirm]}?`} confirmLabel={verbs[confirm]} danger={confirm === "reject"} onCancel={() => setConfirm(null)}
        text={confirm === "approve" ? "Approval means this passed screening. A second step releases it to NGOs." : "The donor will be notified with your note."}
        onConfirm={async () => { await donationService.review(d.id, { decision: confirm, notes, checklist: checks }); setConfirm(null); onDone(`${verbs[confirm]}: done.`); }} />}
    </Modal>
  );
}
