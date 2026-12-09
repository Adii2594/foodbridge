import { useState } from "react";
import { ClipboardList } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { CardSkeletons } from "../../components/Loading";
import StatusBadge from "../../components/StatusBadge";
import useAsync from "../../hooks/useAsync";
import { requestService } from "../../services";
import { STATUS_LABEL, formatDateTime, formatQty } from "../../utils/format";

export default function ManageRequests() {
  const { data, loading, error, reload } = useAsync(requestService.list);
  const [status, setStatus] = useState("");
  const rows = (data || []).filter((r) => !status || r.status === status);
  return (
    <>
      <header className="page-head"><div><h1>Manage food requests</h1><p className="muted">Every NGO request and where it stands.</p></div></header>
      <div className="toolbar"><select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">All statuses</option>{["pending", "accepted", "ready_for_pickup", "collected", "completed", "rejected", "cancelled"].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></div>
      {loading ? <CardSkeletons count={3} /> : error ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? <EmptyState icon={ClipboardList} title="No requests found" /> : (
        <div className="table-wrap"><table className="table card">
          <thead><tr><th>Food</th><th>Donor</th><th>NGO</th><th>Quantity</th><th>Requested</th><th>Status</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td><strong>{r.foodType}</strong></td><td>{r.donorName}</td><td>{r.ngoName}</td><td>{formatQty(r.quantity)} {r.unit}</td><td>{formatDateTime(r.createdAt)}</td><td><StatusBadge status={r.status} /></td></tr>)}</tbody>
        </table></div>
      )}
    </>
  );
}
