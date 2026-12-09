import { Link } from "react-router-dom";
import { CheckCircle2, ClipboardList, Hourglass, PackageSearch, ThumbsUp, Truck } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import StatusBadge from "../../components/StatusBadge";
import SummaryCard from "../../components/SummaryCard";
import VerificationNotice from "../../components/VerificationNotice";
import useAsync from "../../hooks/useAsync";
import { useAuth } from "../../context/AuthContext";
import { dashboardService } from "../../services";
import { formatDateTime, formatQty } from "../../utils/format";

export default function NgoDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(dashboardService.get);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const s = data?.stats;
  const cards = [
    { icon: PackageSearch, label: "Available food donations", value: s?.availableFood }, { icon: ClipboardList, label: "Total food requests", value: s?.totalRequests },
    { icon: ThumbsUp, label: "Approved requests", value: s?.approvedRequests }, { icon: Hourglass, label: "Pending requests", value: s?.pendingRequests, tone: "orange" },
    { icon: CheckCircle2, label: "Completed collections", value: s?.completedCollections }, { icon: Truck, label: "Handovers in progress", value: s?.inProgress, tone: "orange" },
  ];
  return (
    <>
      <header className="page-head"><div><h1>Welcome, {user.name.split(" ")[0]}</h1><p className="muted">Food you can collect and your handover progress.</p></div>
        <Link to="/ngo/available" className="btn btn--primary"><PackageSearch size={18} /> Find food</Link></header>
      <VerificationNotice user={user} />
      <div className="grid grid--summary">{cards.map((c) => loading ? <div key={c.label} className="card skeleton-card"><span className="skeleton skeleton--title" /><span className="skeleton skeleton--short" /></div> : <SummaryCard key={c.label} {...c} value={c.value ?? 0} />)}</div>
      <div className="two-col">
        <section className="card panel"><div className="panel__head"><h2>Recent requests</h2><Link to="/ngo/requests">View all</Link></div>
          {!loading && data.recentRequests.length === 0 ? <EmptyState icon={ClipboardList} title="No requests yet" text="Request food from the available listings." /> : (
            <ul className="rows">{(data?.recentRequests || []).map((r) => <li key={r.id}><div><strong>{r.foodType}</strong><span>{r.donorName} · {formatQty(r.quantity)} {r.unit}</span></div><StatusBadge status={r.status} /></li>)}</ul>)}
        </section>
        <section className="card panel"><div className="panel__head"><h2>Recent activity</h2><Link to="/ngo/notifications">All</Link></div>
          {!loading && data.activity.length === 0 ? <p className="muted">Nothing yet.</p> : (
            <ul className="rows">{(data?.activity || []).map((n) => <li key={n.id}><div><strong>{n.title}</strong><span>{n.body || formatDateTime(n.createdAt)}</span></div></li>)}</ul>)}
        </section>
      </div>
    </>
  );
}
