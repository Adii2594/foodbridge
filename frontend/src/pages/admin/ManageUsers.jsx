import { useState } from "react";
import { Eye, Search, Users } from "lucide-react";
import Alert from "../../components/Alert";
import Confirm from "../../components/Confirm";
import DocLink from "../../components/DocLink";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { CardSkeletons, PageLoader } from "../../components/Loading";
import Modal from "../../components/Modal";
import ReliabilityCard from "../../components/ReliabilityCard";
import StatusBadge from "../../components/StatusBadge";
import useAsync from "../../hooks/useAsync";
import { adminService } from "../../services";
import { formatDate, formatDateTime } from "../../utils/format";

const humanize = (k) => k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

export default function ManageUsers({ role }) {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const { data, loading, error, reload } = useAsync(() => adminService.users(role, term), [role, term]);
  const [viewId, setViewId] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [notice, setNotice] = useState("");
  const title = role === "donor" ? "Manage donors" : "Manage NGOs";

  return (
    <>
      <header className="page-head"><div><h1>{title}</h1><p className="muted">Review accounts, documents and suspend where justified.</p></div></header>
      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); setTerm(q); }}>
        <div className="search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or organization" aria-label="Search" /></div>
        <button className="btn btn--ghost">Search</button>
      </form>
      {loading ? <CardSkeletons count={3} /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? <EmptyState icon={Users} title="No accounts found" /> : (
        <div className="table-wrap"><table className="table card">
          <thead><tr><th>{role === "donor" ? "Donor" : "NGO"}</th><th>Contact</th><th>Verification</th><th>Account</th>{role === "donor" ? <th>Score</th> : <th>Requests</th>}<th /></tr></thead>
          <tbody>{data.map((u) => (
            <tr key={u.id}>
              <td><strong>{u.organization || u.name}</strong><br /><small className="muted">{u.name}</small></td>
              <td>{u.email}<br /><small className="muted">{u.phone}</small></td>
              <td><StatusBadge status={u.verificationStatus} /></td><td><StatusBadge status={u.accountStatus} /></td>
              <td>{role === "donor" ? `${u.reliability.score} · ${u.reliability.label}` : u.requests}</td>
              <td className="table__actions">
                <button className="btn btn--ghost btn--sm" onClick={() => setViewId(u.id)}><Eye size={15} /> View</button>
                {u.accountStatus === "active"
                  ? <button className="btn btn--ghost btn--sm btn--danger" onClick={() => setConfirm({ u, action: "suspend" })}>Suspend</button>
                  : <button className="btn btn--ghost btn--sm" onClick={() => setConfirm({ u, action: "reactivate" })}>Reactivate</button>}
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {viewId && <UserModal id={viewId} onClose={() => setViewId(null)} />}
      {confirm && <Confirm title={confirm.action === "suspend" ? `Suspend ${confirm.u.organization || confirm.u.name}?` : "Reactivate this account?"}
        text={confirm.action === "suspend" ? "They will be signed out of every action until reactivated." : ""} confirmLabel={confirm.action === "suspend" ? "Suspend" : "Reactivate"}
        danger={confirm.action === "suspend"} reasonLabel={confirm.action === "suspend" ? "Reason (shown to the user)" : undefined} onCancel={() => setConfirm(null)}
        onConfirm={async (reason) => { await adminService.setStatus(confirm.u.id, confirm.action, reason); setConfirm(null); setNotice(`Account ${confirm.action === "suspend" ? "suspended" : "reactivated"}.`); reload(); }} />}
    </>
  );
}

function UserModal({ id, onClose }) {
  const { data, loading, error } = useAsync(() => adminService.user(id), [id]);
  return (
    <Modal title="Account details" onClose={onClose}>
      {loading ? <PageLoader /> : error ? <Alert tone="error">{error}</Alert> : (
        <div className="form">
          <dl className="details">
            <div><dt>Name</dt><dd>{data.name}</dd></div><div><dt>Email</dt><dd>{data.email}</dd></div><div><dt>Phone</dt><dd>{data.phone || "–"}</dd></div><div><dt>Joined</dt><dd>{formatDate(data.createdAt)}</dd></div>
            {Object.entries(data.profile || {}).map(([k, v]) => <div key={k}><dt>{humanize(k)}</dt><dd>{v || "–"}</dd></div>)}
          </dl>
          <h3>Documents</h3>
          {data.documents.length ? <div className="doc-list">{data.documents.map((d) => <DocLink key={d.id} doc={d} />)}</div> : <p className="muted">None uploaded.</p>}
          <h3>Verification history</h3>
          {data.verificationHistory.length ? <ul className="rows">{data.verificationHistory.map((h) => <li key={h.id}><div><strong>{formatDateTime(h.createdAt)}</strong><span>{h.reviewNotes || "No notes"}{h.foscosChecked ? " · cross-checked on FoSCoS" : ""}</span></div><StatusBadge status={h.status} /></li>)}</ul> : <p className="muted">No submissions.</p>}
          {data.reliability && <ReliabilityCard data={data.reliability} />}
        </div>
      )}
    </Modal>
  );
}
