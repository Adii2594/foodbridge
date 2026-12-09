import { useState } from "react";
import { MessageSquareWarning } from "lucide-react";
import Alert from "../../components/Alert";
import Confirm from "../../components/Confirm";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { CardSkeletons } from "../../components/Loading";
import StatusBadge from "../../components/StatusBadge";
import useAsync from "../../hooks/useAsync";
import { feedbackService } from "../../services";
import { formatDateTime } from "../../utils/format";

export default function AdminFeedback() {
  const [tab, setTab] = useState("complaints");
  const { data, loading, error, reload } = useAsync(() => feedbackService.list(tab === "complaints"), [tab]);
  const [confirm, setConfirm] = useState(null);
  const [notice, setNotice] = useState("");
  const actions = { reviewed: "Mark reviewed", action_taken: "Action taken", dismissed: "Dismiss" };

  return (
    <>
      <header className="page-head"><div><h1>NGO feedback</h1><p className="muted">Ratings from completed handovers and reported food-quality concerns.</p></div></header>
      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      <div className="tabs" role="tablist">{[["complaints", "Complaints"], ["all", "All feedback"]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "is-active" : ""} onClick={() => setTab(k)}>{l}</button>)}</div>
      {loading ? <CardSkeletons count={2} /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? <EmptyState icon={MessageSquareWarning} title="Nothing here" text="Feedback appears after NGOs complete handovers." /> : (
        <div className="stack">{data.map((f) => (
          <article key={f.id} className="card">
            <div className="request__head"><h3>{f.foodType} · {f.donorName}</h3>{f.complaintStatus !== "none" && <StatusBadge status={f.complaintStatus} />}</div>
            <p className="muted">From {f.ngoName} · {formatDateTime(f.createdAt)}</p>
            <p>Overall {f.overall}/5 · food {f.foodCondition} · packaging {f.packagingQuality} · quantity {f.quantityAccuracy} · communication {f.donorCommunication} · handover {f.handoverExperience}</p>
            {f.comments && <p className="request__msg">“{f.comments}”</p>}
            {f.complaintStatus !== "none" && <p className="notice-box"><strong>Concern:</strong> {f.concernDetails}</p>}
            {f.adminNote && <p className="muted"><strong>Admin note:</strong> {f.adminNote}</p>}
            {f.complaintStatus === "open" && <div className="form__actions mt">{Object.entries(actions).map(([k, l]) => <button key={k} className="btn btn--ghost btn--sm" onClick={() => setConfirm({ f, status: k })}>{l}</button>)}</div>}
          </article>
        ))}</div>
      )}
      {confirm && <Confirm title={`${actions[confirm.status]}?`} text="The NGO will be notified with your note." confirmLabel={actions[confirm.status]} reasonLabel="Note about this complaint" onCancel={() => setConfirm(null)}
        onConfirm={async (note) => { await feedbackService.review(confirm.f.id, { status: confirm.status, note }); setConfirm(null); setNotice("Complaint updated."); reload(); }} />}
    </>
  );
}
