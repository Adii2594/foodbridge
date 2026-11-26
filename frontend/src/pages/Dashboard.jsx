import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, ClipboardList, FilePlus2, HandHeart, Hourglass, PackageSearch, Scale, Utensils } from "lucide-react";
import useAsync from "../hooks/useAsync";
import { useAuth } from "../context/AuthContext";
import { dashboardService } from "../services/dashboardService";
import { donationService } from "../services/donationService";
import { requestService } from "../services/requestService";
import SummaryCard from "../components/SummaryCard";
import StatusBadge from "../components/StatusBadge";
import Alert from "../components/Alert";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import { formatDateTime, formatQty } from "../utils/format";

export default function Dashboard() {
  const { user } = useAuth();
  const isDonor = user.role === "donor";
  const stats = useAsync(dashboardService.get);
  const donations = useAsync(donationService.list);
  const requests = useAsync(requestService.list);

  const loading = stats.loading || donations.loading || requests.loading;
  const error = stats.error || donations.error || requests.error;
  const reload = () => { stats.reload(); donations.reload(); requests.reload(); };

  if (error) return <ErrorState message={error} onRetry={reload} />;

  const s = stats.data?.stats;
  const donationList = donations.data || [];
  const requestList = requests.data || [];
  const recentDonations = [...donationList].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);
  const recentRequests = requestList.slice(0, 4);

  const cards = isDonor ? [
    { icon: Utensils, label: "Donations listed", value: s?.total },
    { icon: PackageSearch, label: "Available now", value: donationList.filter((d) => d.status === "available").length },
    { icon: Hourglass, label: "Requests awaiting you", value: requestList.filter((r) => r.status === "pending").length, tone: "orange" },
    { icon: Scale, label: "Units delivered", value: s && formatQty(s.quantityDelivered) },
  ] : [
    { icon: PackageSearch, label: "Food available now", value: donationList.length },
    { icon: ClipboardList, label: "Requests made", value: s?.total, tone: "orange" },
    { icon: CheckCircle2, label: "Completed handovers", value: s?.completedHandovers },
    { icon: Scale, label: "Units received", value: s && formatQty(s.quantityDelivered) },
  ];

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Welcome back, {user.name.split(" ")[0]}</h1>
          <p className="muted">{isDonor ? "Here's how your donations are doing." : "Here's the food you can collect and your request activity."}</p>
        </div>
        <div className="page-head__actions">
          {isDonor ? (
            <Link to="/app/donations/new" className="btn btn--primary"><FilePlus2 size={18} /> Add donation</Link>
          ) : (
            <Link to="/app/donations" className="btn btn--primary"><PackageSearch size={18} /> Find food</Link>
          )}
          <Link to="/app/requests" className="btn btn--ghost"><HandHeart size={18} /> {isDonor ? "Review requests" : "My requests"}</Link>
        </div>
      </header>

      {user.role === "ngo" && !user.verified && (
        <Alert tone="warning" className="mb">Your NGO is awaiting admin verification. You can browse food now, and requests unlock once you're approved.</Alert>
      )}

      <div className="grid grid--summary">
        {cards.map((c) => (loading ? <div key={c.label} className="card skeleton-card"><span className="skeleton skeleton--title" /><span className="skeleton skeleton--short" /></div>
          : <SummaryCard key={c.label} {...c} value={c.value ?? 0} />))}
      </div>

      <div className="two-col">
        <section className="card panel">
          <div className="panel__head"><h2>{isDonor ? "Recent donations" : "Newly available"}</h2><Link to="/app/donations">View all <ArrowRight size={15} /></Link></div>
          {!loading && recentDonations.length === 0 ? (
            <EmptyState icon={PackageSearch} title={isDonor ? "No donations yet" : "Nothing available right now"}
              text={isDonor ? "List your first surplus food to get started." : "New listings appear here as donors add them."} />
          ) : (
            <ul className="rows">
              {recentDonations.map((d) => (
                <li key={d.id}>
                  <div><strong>{d.foodType}</strong><span>{formatQty(d.remaining)} {d.unit} · {d.pickupAddress}</span></div>
                  <StatusBadge status={d.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card panel">
          <div className="panel__head"><h2>Recent requests</h2><Link to="/app/requests">View all <ArrowRight size={15} /></Link></div>
          {!loading && recentRequests.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No requests yet"
              text={isDonor ? "When NGOs request your food, you'll see them here." : "Request food from the listings to see progress here."} />
          ) : (
            <ul className="rows">
              {recentRequests.map((r) => (
                <li key={r.id}>
                  <div><strong>{r.foodType}: {formatQty(r.quantity)} {r.unit}</strong><span>{isDonor ? r.ngoName : "Your request"} · {formatDateTime(r.createdAt)}</span></div>
                  <StatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
