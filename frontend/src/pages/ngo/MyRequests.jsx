import { useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import Alert from "../../components/Alert";
import Confirm from "../../components/Confirm";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { CardSkeletons } from "../../components/Loading";
import RequestTrack from "../../components/RequestTrack";
import StatusBadge from "../../components/StatusBadge";
import useAsync from "../../hooks/useAsync";
import { requestService } from "../../services";
import { STATUS_LABEL, formatDateTime, formatQty } from "../../utils/format";

const FILTERS = ["all", "pending", "accepted", "ready_for_pickup", "collected", "completed", "rejected", "cancelled"];

export default function MyRequests() {
  const { data, loading, error, reload } = useAsync(requestService.list);
  const [filter, setFilter] = useState("all");
  const [confirm, setConfirm] = useState(null);
  const [notice, setNotice] = useState("");
  const count = (f) => (f === "all" ? data?.length : data?.filter((r) => r.status === f).length) || 0;
  const items = (data || []).filter((r) => filter === "all" || r.status === filter);

  return (
    <>
      <header className="page-head"><div><h1>My requests</h1><p className="muted">Everything you've asked for, and where it stands.</p></div><Link to="/ngo/available" className="btn btn--primary">Find food</Link></header>
      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      <div className="tabs" role="tablist">{FILTERS.map((f) => <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? "is-active" : ""} onClick={() => setFilter(f)}>{f === "all" ? "All" : STATUS_LABEL[f]} <span>{count(f)}</span></button>)}</div>
      {loading ? <CardSkeletons count={3} /> : error ? <ErrorState message={error} onRetry={reload} /> : items.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No requests here" text="Request food from the available listings." action={<Link to="/ngo/available" className="btn btn--primary">Find food</Link>} />
      ) : (
        <div className="stack">{items.map((r) => (
          <article key={r.id} className="card request">
            <div className="request__main">
              <div className="request__head"><h3>{r.foodType}: {formatQty(r.quantity)} {r.unit}</h3><StatusBadge status={r.status} /></div>
              <p className="muted">{r.donorName} · requested {formatDateTime(r.createdAt)}</p>
              <RequestTrack status={r.status} />
            </div>
            <div className="request__actions">
              {["accepted", "ready_for_pickup", "collected", "completed"].includes(r.status) && <Link to="/ngo/handovers" className="btn btn--ghost btn--sm">Open handover</Link>}
              {["pending", "accepted"].includes(r.status) && <button className="btn btn--ghost btn--sm btn--danger" onClick={() => setConfirm(r)}>Cancel</button>}
            </div>
          </article>
        ))}</div>
      )}
      {confirm && <Confirm title="Cancel this request?" text={`The donor will be told you no longer need “${confirm.foodType}”.`} confirmLabel="Cancel request" danger onCancel={() => setConfirm(null)}
        onConfirm={async () => { await requestService.act(confirm.id, "cancel"); setConfirm(null); setNotice("Request cancelled."); reload(); }} />}
    </>
  );
}
