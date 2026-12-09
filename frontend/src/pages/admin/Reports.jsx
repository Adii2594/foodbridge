import ErrorState from "../../components/ErrorState";
import { PageLoader } from "../../components/Loading";
import StatusBadge from "../../components/StatusBadge";
import SummaryCard from "../../components/SummaryCard";
import useAsync from "../../hooks/useAsync";
import { adminService } from "../../services";
import { CheckCircle2, MessageSquareWarning, Star, Utensils } from "lucide-react";
import { formatDateTime } from "../../utils/format";

function Bars({ title, data, badge }) {
  const entries = Object.entries(data || {});
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <section className="card"><h3>{title}</h3>
      {entries.length === 0 ? <p className="muted">No data yet.</p> : (
        <ul className="bars">{entries.map(([k, v]) => <li key={k}><span>{badge ? <StatusBadge status={k} /> : k}</span><div><i style={{ width: `${(v / max) * 100}%` }} /></div><b>{v}</b></li>)}</ul>
      )}
    </section>
  );
}

export default function Reports() {
  const reports = useAsync(adminService.reports);
  const audit = useAsync(adminService.auditLogs);
  const messages = useAsync(adminService.contactMessages);
  if (reports.loading) return <PageLoader />;
  if (reports.error) return <ErrorState message={reports.error} onRetry={reports.reload} />;
  const r = reports.data;

  return (
    <>
      <header className="page-head"><div><h1>Reports and analytics</h1><p className="muted">Platform activity, audit trail and contact messages.</p></div></header>
      <div className="grid grid--summary">
        <SummaryCard icon={Utensils} label="Meals in completed donations" value={r.mealsCompleted} />
        <SummaryCard icon={Star} label="Average NGO rating" value={r.averageRating ? r.averageRating.toFixed(1) : "–"} />
        <SummaryCard icon={MessageSquareWarning} label="Open complaints" value={r.openComplaints} tone="orange" />
        <SummaryCard icon={CheckCircle2} label="Completed handovers" value={r.handoversByStatus.completed || 0} />
      </div>
      <div className="two-col">
        <Bars title="Donations by status" data={r.donationsByStatus} badge /><Bars title="Requests by status" data={r.requestsByStatus} badge />
      </div>
      <div className="two-col mt"><Bars title="Donations per month (last 6 months)" data={r.donationsByMonth} /><Bars title="Handovers by status" data={r.handoversByStatus} badge /></div>

      <section className="card mt"><h2>Audit log</h2>
        {audit.loading ? <p className="muted">Loading…</p> : audit.error ? <p className="muted">{audit.error}</p> : (
          <div className="table-wrap"><table className="table"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Item</th></tr></thead>
            <tbody>{audit.data.map((a) => <tr key={a.id}><td>{formatDateTime(a.createdAt)}</td><td>{a.actor || "System"}</td><td>{a.action}</td><td>{a.entityType} #{a.entityId}</td></tr>)}</tbody></table></div>
        )}
      </section>

      <section className="card mt"><h2>Contact messages</h2>
        {messages.loading ? <p className="muted">Loading…</p> : messages.data?.length === 0 ? <p className="muted">No messages yet.</p> : (
          <ul className="rows">{(messages.data || []).map((m) => <li key={m.id}><div><strong>{m.subject}</strong><span>{m.name} · {m.email} · {formatDateTime(m.createdAt)}</span><span className="wrap">{m.message}</span></div></li>)}</ul>
        )}
      </section>
    </>
  );
}
