import { Link } from "react-router-dom";
import { Building2, CheckCircle2, ClipboardList, FileCheck2, HeartHandshake, ListChecks, MessageSquareWarning, PackageCheck, ShieldCheck, ThumbsDown, ThumbsUp, Users } from "lucide-react";
import ErrorState from "../../components/ErrorState";
import SummaryCard from "../../components/SummaryCard";
import useAsync from "../../hooks/useAsync";
import { adminService } from "../../services";

export default function AdminDashboard() {
  const { data, loading, error, reload } = useAsync(adminService.dashboard);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const d = data || {};
  const cards = [
    [Users, "Registered donors", d.donors], [Building2, "Registered NGOs", d.ngos], [ShieldCheck, "Verified donors", d.verifiedDonors], [ShieldCheck, "Verified NGOs", d.verifiedNgos],
    [FileCheck2, "Pending verifications", d.pendingVerifications, "orange"], [ListChecks, "Food awaiting review", d.pendingFoodReviews, "orange"],
    [PackageCheck, "Total food donations", d.totalDonations], [ThumbsUp, "Approved donations", d.approvedDonations], [ThumbsDown, "Rejected donations", d.rejectedDonations],
    [CheckCircle2, "Completed donations", d.completedDonations], [ClipboardList, "Total food requests", d.totalRequests], [MessageSquareWarning, "Open complaints", d.openComplaints, "orange"],
  ];
  return (
    <>
      <header className="page-head"><div><h1>Admin dashboard</h1><p className="muted">Verification queues and platform activity.</p></div>
        <div className="page-head__actions"><Link to="/admin/food-verification" className="btn btn--primary"><HeartHandshake size={18} /> Review food</Link><Link to="/admin/ngo-verification" className="btn btn--ghost">Verify NGOs</Link></div></header>
      <div className="grid grid--summary">{cards.map(([icon, label, value, tone]) => loading ? <div key={label} className="card skeleton-card"><span className="skeleton skeleton--title" /></div> : <SummaryCard key={label} icon={icon} label={label} value={value ?? 0} tone={tone} />)}</div>
    </>
  );
}
