import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import useAsync from "../hooks/useAsync";
import { useAuth } from "../context/AuthContext";
import { requestService } from "../services/requestService";
import { getErrorMessage } from "../services/api";
import StatusBadge from "../components/StatusBadge";
import RequestTrack from "../components/RequestTrack";
import Alert from "../components/Alert";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import { CardSkeletons } from "../components/Loading";
import { STATUS_LABEL, formatDateTime, formatQty } from "../utils/format";

const FILTERS = ["all", "pending", "accepted", "picked_up", "completed", "rejected"];

export default function Requests() {
  const { user } = useAuth();
  const isDonor = user.role === "donor";
  const { data, loading, error, reload } = useAsync(requestService.list);
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const counts = useMemo(() => {
    const c = { all: data?.length || 0 };
    (data || []).forEach((r) => { c[r.status] = (c[r.status] || 0) + 1; });
    return c;
  }, [data]);
  const items = (data || []).filter((r) => filter === "all" || r.status === filter);

  async function act(id, action, doneMessage) {
    setBusyId(id);
    setActionError("");
    setNotice("");
    try { await requestService.act(id, action); setNotice(doneMessage); await reload(); }
    catch (err) { setActionError(getErrorMessage(err)); }
    finally { setBusyId(null); }
  }

  const actionsFor = (r) => {
    const busy = busyId === r.id;
    if (isDonor && r.status === "pending") return (<>
      <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => act(r.id, "accept", "Request accepted.")}>Accept</button>
      <button className="btn btn--ghost btn--sm btn--danger" disabled={busy} onClick={() => act(r.id, "reject", "Request rejected.")}>Reject</button>
    </>);
    if (isDonor && r.status === "picked_up") return <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => act(r.id, "complete", "Handover confirmed. Thank you!")}>Confirm handover</button>;
    if (!isDonor && r.status === "accepted") return <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => act(r.id, "pickup", "Marked as picked up.")}>Mark picked up</button>;
    return null;
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{isDonor ? "Requests for your food" : "My requests"}</h1>
          <p className="muted">{isDonor ? "Accept requests, then confirm once the NGO has collected." : "Track each request from pending to completed."}</p>
        </div>
        {!isDonor && <Link to="/app/donations" className="btn btn--primary">Find food</Link>}
      </header>

      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      {actionError && <Alert tone="error" className="mb">{actionError}</Alert>}

      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? "is-active" : ""} onClick={() => setFilter(f)}>
            {f === "all" ? "All" : STATUS_LABEL[f]} <span>{counts[f] || 0}</span>
          </button>
        ))}
      </div>

      {loading ? <CardSkeletons count={3} /> : error ? <ErrorState message={error} onRetry={reload} /> : items.length === 0 ? (
        <EmptyState icon={ClipboardList} title={data?.length ? "Nothing in this status" : "No requests yet"}
          text={data?.length ? "Choose another tab to see other requests."
            : isDonor ? "When a verified NGO requests your food, it will show up here." : "Browse available food and send your first request."}
          action={!isDonor && !data?.length && <Link to="/app/donations" className="btn btn--primary">Find food</Link>} />
      ) : (
        <div className="stack">
          {items.map((r) => (
            <article key={r.id} className="card request">
              <div className="request__main">
                <div className="request__head">
                  <h3>{r.foodType}: {formatQty(r.quantity)} {r.unit}</h3>
                  <StatusBadge status={r.status} />
                </div>
                <p className="muted">{isDonor ? `Requested by ${r.ngoName}` : "Your request"} · {formatDateTime(r.createdAt)}</p>
                {r.message && <p className="request__msg">“{r.message}”</p>}
                <RequestTrack status={r.status} />
              </div>
              <div className="request__actions">{actionsFor(r)}</div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
