import { useState } from "react";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import useAsync from "../hooks/useAsync";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";
import Alert from "../components/Alert";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import { CardSkeletons } from "../components/Loading";
import { formatDate } from "../utils/format";

export default function Admin() {
  const { data, loading, error, reload } = useAsync(authService.pendingNgos);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  async function verify(ngo) {
    setBusyId(ngo.id);
    setActionError("");
    try { await authService.verifyNgo(ngo.id); setNotice(`${ngo.organization || ngo.name} is now verified.`); await reload(); }
    catch (err) { setActionError(getErrorMessage(err)); }
    finally { setBusyId(null); }
  }

  return (
    <>
      <header className="page-head"><div><h1>NGO approvals</h1><p className="muted">Verify registration details before an NGO can request food.</p></div></header>
      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      {actionError && <Alert tone="error" className="mb">{actionError}</Alert>}

      {loading ? <CardSkeletons count={2} /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="All caught up" text="No NGOs are waiting for verification." />
      ) : (
        <div className="stack">
          {data.map((n) => (
            <article key={n.id} className="card request">
              <div className="request__main">
                <h3>{n.organization || n.name}</h3>
                <p className="muted">Contact: {n.name} · {n.email}{n.phone && ` · ${n.phone}`}</p>
                <p><strong>Registration no.</strong> {n.registrationNo || "Not provided"}</p>
                {n.address && <p className="muted">{n.address}</p>}
              </div>
              <div className="request__actions">
                <button className="btn btn--primary btn--sm" disabled={busyId === n.id} onClick={() => verify(n)}><BadgeCheck size={16} /> Approve</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
