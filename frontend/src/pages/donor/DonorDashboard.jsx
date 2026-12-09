import { Link } from "react-router-dom";
import { CheckCircle2, ClipboardList, Clock, FilePlus2, HandHeart, PackageSearch, Utensils } from "lucide-react";
import Alert from "../../components/Alert";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import ReliabilityCard from "../../components/ReliabilityCard";
import StatusBadge from "../../components/StatusBadge";
import SummaryCard from "../../components/SummaryCard";
import VerificationNotice from "../../components/VerificationNotice";
import useAsync from "../../hooks/useAsync";
import { useAuth } from "../../context/AuthContext";
import { dashboardService } from "../../services";
import { formatDateTime, formatQty } from "../../utils/format";

export default function DonorDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(dashboardService.get);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const s = data?.stats;
  const cards = [
    { icon: Utensils, label: "Total donations", value: s?.total }, { icon: PackageSearch, label: "Active donations", value: s?.active },
    { icon: CheckCircle2, label: "Completed donations", value: s?.completed }, { icon: Clock, label: "Pending donations", value: s?.pending, tone: "orange" },
  ];

  return (
    <>
      <header className="page-head">
        <div><h1>Welcome, {user.name.split(" ")[0]}</h1><p className="muted">Here's how your donations are doing.</p></div>
        <Link to="/donor/donate" className="btn btn--primary"><FilePlus2 size={18} /> Donate food</Link>
      </header>
      <VerificationNotice user={user} />

      <div className="grid grid--summary">
        {cards.map((c) => loading ? <div key={c.label} className="card skeleton-card"><span className="skeleton skeleton--title" /><span className="skeleton skeleton--short" /></div> : <SummaryCard key={c.label} {...c} value={c.value ?? 0} />)}
      </div>

      {s?.requestsAwaiting > 0 && (
        <Alert tone="info" className="mb"><strong>{s.requestsAwaiting} NGO request{s.requestsAwaiting > 1 ? "s" : ""} waiting for your answer.</strong> <Link to="/donor/donations">Review requests</Link></Alert>
      )}

      <div className="two-col">
        <section className="card panel">
          <div className="panel__head"><h2>Recent donations</h2><Link to="/donor/donations">View all</Link></div>
          {!loading && data.recentDonations.length === 0 ? <EmptyState icon={PackageSearch} title="No donations yet" text="List your first surplus food." /> : (
            <ul className="rows">{(data?.recentDonations || []).map((d) => (
              <li key={d.id}><div><strong>{d.foodType}</strong><span>{formatQty(d.quantity)} {d.unit} · use by {formatDateTime(d.expiresAt)}</span></div><StatusBadge status={d.status} /></li>
            ))}</ul>
          )}
        </section>
        <section className="card panel">
          <div className="panel__head"><h2>NGO requests</h2><Link to="/donor/donations">Manage</Link></div>
          {!loading && data.pendingRequests.length === 0 ? <EmptyState icon={ClipboardList} title="No pending requests" text="Requests from verified NGOs appear here." /> : (
            <ul className="rows">{(data?.pendingRequests || []).map((r) => (
              <li key={r.id}><div><strong>{r.ngoName}</strong><span>wants “{r.foodType}” · {formatDateTime(r.createdAt)}</span></div><StatusBadge status={r.status} /></li>
            ))}</ul>
          )}
        </section>
      </div>

      <div className="two-col mt">
        <ReliabilityCard data={data?.reliability} />
        <section className="card panel">
          <div className="panel__head"><h2>Recent activity</h2><Link to="/donor/notifications">All</Link></div>
          {!loading && data.activity.length === 0 ? <p className="muted">Nothing yet.</p> : (
            <ul className="rows">{(data?.activity || []).map((n) => <li key={n.id}><div><strong>{n.title}</strong><span>{n.body || formatDateTime(n.createdAt)}</span></div></li>)}</ul>
          )}
        </section>
      </div>
    </>
  );
}
