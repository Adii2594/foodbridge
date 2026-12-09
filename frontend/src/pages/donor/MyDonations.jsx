import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Eye, PackageOpen, Pencil, Plus, Send, X } from "lucide-react";
import Alert from "../../components/Alert";
import Confirm from "../../components/Confirm";
import DonationInfo from "../../components/DonationInfo";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { CardSkeletons } from "../../components/Loading";
import Modal from "../../components/Modal";
import RequestTrack from "../../components/RequestTrack";
import SecureImage from "../../components/SecureImage";
import StatusBadge from "../../components/StatusBadge";
import useAsync from "../../hooks/useAsync";
import { donationService, requestService } from "../../services";
import { getErrorMessage } from "../../services/api";
import { formatDateTime, formatQty } from "../../utils/format";

const GROUPS = { all: null, review: ["draft", "submitted", "pending_review", "needs_info", "on_hold", "approved"], live: ["available", "requested", "accepted", "ready_for_pickup", "collected"], done: ["completed"], closed: ["rejected", "cancelled", "expired"] };
const GROUP_LABEL = { all: "All", review: "Drafts and review", live: "Live", done: "Completed", closed: "Closed" };

export default function MyDonations() {
  const location = useLocation();
  const donations = useAsync(donationService.list);
  const requests = useAsync(requestService.list);
  const [group, setGroup] = useState("all");
  const [view, setView] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [error, setError] = useState("");

  const byDonation = useMemo(() => (requests.data || []).reduce((m, r) => ((m[r.donationId] ||= []).push(r), m), {}), [requests.data]);
  const items = (donations.data || []).filter((d) => !GROUPS[group] || GROUPS[group].includes(d.status));
  const reloadAll = () => { donations.reload(); requests.reload(); };

  async function run(fn, done) {
    setError(""); setNotice("");
    try { await fn(); setNotice(done); reloadAll(); } catch (e) { setError(getErrorMessage(e)); }
  }

  const requestActions = (r) => ({
    pending: [["Accept", "primary", () => run(() => requestService.act(r.id, "accept"), "Request accepted. Other pending requests were declined.")], ["Decline", "ghost", () => setConfirm({ title: "Decline this request?", text: `${r.ngoName} will be told their request was declined.`, label: "Decline", fn: () => requestService.act(r.id, "reject"), done: "Request declined." })]],
    accepted: [["Mark ready for pickup", "primary", () => run(() => requestService.ready(r.id), "Marked ready. The NGO will inspect the food on collection.")]],
    collected: [["Confirm handover", "primary", () => run(() => requestService.complete(r.id), "Handover confirmed. Thank you!")]],
  }[r.status] || []);

  return (
    <>
      <header className="page-head"><div><h1>My donations</h1><p className="muted">Track every donation from draft to handover.</p></div>
        <Link to="/donor/donate" className="btn btn--primary"><Plus size={18} /> Donate food</Link></header>
      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      {error && <Alert tone="error" className="mb">{error}</Alert>}

      <div className="tabs" role="tablist">{Object.keys(GROUPS).map((g) => <button key={g} role="tab" aria-selected={group === g} className={group === g ? "is-active" : ""} onClick={() => setGroup(g)}>{GROUP_LABEL[g]}</button>)}</div>

      {donations.loading ? <CardSkeletons count={3} /> : donations.error ? <ErrorState message={donations.error} onRetry={reloadAll} /> : items.length === 0 ? (
        <EmptyState icon={PackageOpen} title="Nothing here yet" text="Donations in this group will appear here." action={<Link to="/donor/donate" className="btn btn--primary">Donate food</Link>} />
      ) : (
        <div className="stack">{items.map((d) => (
          <article key={d.id} className="card mydonation">
            <div className="mydonation__head">
              <SecureImage docId={d.imageId} alt="" className="mydonation__img" />
              <div className="mydonation__main">
                <div className="request__head"><h3>{d.foodType}</h3><StatusBadge status={d.status} /></div>
                <p className="muted">{formatQty(d.quantity)} {d.unit}{d.mealsCount ? ` · ${d.mealsCount} meals` : ""} · use by {formatDateTime(d.expiresAt)}</p>
                {d.reviewNote && ["needs_info", "rejected", "on_hold", "approved"].includes(d.status) && <p className="notice-box"><strong>Admin note:</strong> {d.reviewNote}</p>}
                {d.safetyGaps?.length > 0 && ["draft", "needs_info"].includes(d.status) && <p className="muted">To submit: {d.safetyGaps.join("; ")}.</p>}
              </div>
              <div className="mydonation__actions">
                <button className="btn btn--ghost btn--sm" onClick={() => setView(d)}><Eye size={15} /> Details</button>
                {["draft", "needs_info"].includes(d.status) && <Link className="btn btn--ghost btn--sm" to={`/donor/donate?edit=${d.id}`}><Pencil size={15} /> Edit</Link>}
                {["draft", "needs_info"].includes(d.status) && <button className="btn btn--primary btn--sm" onClick={() => run(() => donationService.submit(d.id), "Submitted for review.")}><Send size={15} /> Submit</button>}
                {!["completed", "rejected", "cancelled", "expired", "collected"].includes(d.status) && <button className="btn btn--ghost btn--sm btn--danger" onClick={() => setConfirm({ title: `Cancel “${d.foodType}”?`, text: "Any open NGO requests will be cancelled.", label: "Cancel donation", fn: () => donationService.cancel(d.id), done: "Donation cancelled." })}><X size={15} /> Cancel</button>}
              </div>
            </div>
            {(byDonation[d.id] || []).filter((r) => r.status !== "cancelled").map((r) => (
              <div key={r.id} className="subrequest">
                <div className="request__head"><strong>{r.ngoName}</strong><StatusBadge status={r.status} /></div>
                {r.message && <p className="request__msg">“{r.message}”</p>}
                {r.contact && <p className="muted">Contact: {r.contact.name}{r.contact.phone ? ` · ${r.contact.phone}` : ""}</p>}
                {r.handover && <p className="muted">Pickup inspection: packaging {r.handover.packagingCondition}, appearance {r.handover.appearanceCondition}, label {r.handover.labelInfoPresent ? "present" : "missing"}. {r.handover.decision === "rejected" ? `Rejected: ${r.handover.rejectionReason}` : "Accepted."}</p>}
                <RequestTrack status={r.status} />
                <div className="mydonation__actions">{requestActions(r).map(([label, kind, fn]) => <button key={label} className={`btn btn--${kind} btn--sm`} onClick={fn}>{label}</button>)}</div>
              </div>
            ))}
          </article>
        ))}</div>
      )}

      {view && <Modal title={view.foodType} onClose={() => setView(null)}><DonationInfo d={view} showDonor={false} /></Modal>}
      {confirm && <Confirm title={confirm.title} text={confirm.text} confirmLabel={confirm.label} danger onCancel={() => setConfirm(null)}
        onConfirm={async () => { await confirm.fn(); setConfirm(null); setNotice(confirm.done); reloadAll(); }} />}
    </>
  );
}
