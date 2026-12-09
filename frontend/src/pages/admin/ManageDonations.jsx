import { useState } from "react";
import { Eye, PackageOpen, Search } from "lucide-react";
import Alert from "../../components/Alert";
import DonationInfo from "../../components/DonationInfo";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { CardSkeletons } from "../../components/Loading";
import Modal from "../../components/Modal";
import StatusBadge from "../../components/StatusBadge";
import useAsync from "../../hooks/useAsync";
import { donationService } from "../../services";
import { getErrorMessage } from "../../services/api";
import { STATUS_LABEL, formatDateTime, formatQty } from "../../utils/format";

const STATUSES = ["draft", "submitted", "pending_review", "needs_info", "on_hold", "approved", "rejected", "available", "requested", "accepted", "ready_for_pickup", "collected", "completed", "cancelled", "expired"];

export default function ManageDonations() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const { data, loading, error, reload } = useAsync(() => donationService.adminList({ status: status || undefined, q: term || undefined }), [status, term]);
  const [view, setView] = useState(null);
  const [msg, setMsg] = useState({ tone: "", text: "" });

  async function release(d) {
    try { await donationService.release(d.id); setMsg({ tone: "success", text: "Released to verified NGOs." }); setView(null); reload(); }
    catch (e) { setMsg({ tone: "error", text: getErrorMessage(e) }); }
  }

  return (
    <>
      <header className="page-head"><div><h1>Manage food donations</h1><p className="muted">Every donation on the platform, with its current status.</p></div></header>
      {msg.text && <Alert tone={msg.tone} className="mb">{msg.text}</Alert>}
      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); setTerm(q); }}>
        <div className="search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search food or donor" aria-label="Search" /></div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
        <button className="btn btn--ghost">Search</button>
      </form>
      {loading ? <CardSkeletons count={3} /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? <EmptyState icon={PackageOpen} title="No donations found" /> : (
        <div className="table-wrap"><table className="table card">
          <thead><tr><th>Food</th><th>Donor</th><th>Quantity</th><th>Use by</th><th>Status</th><th /></tr></thead>
          <tbody>{data.map((d) => (
            <tr key={d.id}><td><strong>{d.foodType}</strong></td><td>{d.donorName}</td><td>{formatQty(d.quantity)} {d.unit}</td><td>{formatDateTime(d.expiresAt)}</td><td><StatusBadge status={d.status} /></td>
              <td className="table__actions"><button className="btn btn--ghost btn--sm" onClick={() => setView(d)}><Eye size={15} /> View</button></td></tr>
          ))}</tbody>
        </table></div>
      )}
      {view && <Modal title={view.foodType} onClose={() => setView(null)}><DonationInfo d={view} />
        {view.status === "approved" && <button className="btn btn--primary btn--block mt" onClick={() => release(view)}>Release to verified NGOs</button>}</Modal>}
    </>
  );
}
