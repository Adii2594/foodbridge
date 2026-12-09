import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { BarChart3, Bell, Building2, ClipboardList, FileCheck2, FilePlus2, Globe, HandHeart, LayoutDashboard, ListChecks, LogOut,
  MessageSquareWarning, PackageSearch, Settings, ShieldCheck, Truck, UserRound, Users, Utensils } from "lucide-react";
import Logo from "./Logo";
import { homePathFor, useAuth } from "../context/AuthContext";
import { notificationService } from "../services";
import { initials } from "../utils/format";

const NAV = {
  donor: [
    ["/donor", "Dashboard", LayoutDashboard, true], ["/donor/donate", "Donate Food", FilePlus2], ["/donor/donations", "My Donations", PackageSearch],
    ["/donor/profile", "My Profile", UserRound], ["/donor/settings", "Settings", Settings],
  ],
  ngo: [
    ["/ngo", "Dashboard", LayoutDashboard, true], ["/ngo/available", "Available Food", Utensils], ["/ngo/requests", "My Requests", ClipboardList],
    ["/ngo/handovers", "Food Handover / Tracking", Truck], ["/ngo/profile", "My Profile", UserRound], ["/ngo/settings", "Settings", Settings],
  ],
  admin: [
    ["/admin", "Admin Dashboard", LayoutDashboard, true], ["/admin/donors", "Manage Donors", Users], ["/admin/ngos", "Manage NGOs", Building2],
    ["/admin/donor-verification", "Donor Verification", FileCheck2], ["/admin/ngo-verification", "NGO Verification", ShieldCheck],
    ["/admin/food-verification", "Food Donation Verification", ListChecks], ["/admin/donations", "Manage Food Donations", PackageSearch],
    ["/admin/requests", "Manage Food Requests", HandHeart], ["/admin/handovers", "Food Handover Tracking", Truck],
    ["/admin/feedback", "NGO Feedback", MessageSquareWarning], ["/admin/reports", "Reports and Analytics", BarChart3],
  ],
};
const ROLE_LABEL = { donor: "Food donor", ngo: "NGO", admin: "Administrator" };

export default function Sidebar({ open }) {
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);
  const base = homePathFor(user);

  useEffect(() => {
    const load = () => notificationService.list().then((d) => setUnread(d.unread)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);

  return (
    <aside className={`sidebar ${open ? "is-open" : ""}`}>
      <Logo to={base} light />
      <nav className="sidebar__nav" aria-label="Dashboard">
        {NAV[user.role].map(([to, label, Icon, end]) => <NavLink key={to} to={to} end={end}><Icon size={19} /> {label}</NavLink>)}
        <NavLink to={`${base}/notifications`}><Bell size={19} /> Notifications {unread > 0 && <span className="sidebar__count">{unread}</span>}</NavLink>
      </nav>
      <div className="sidebar__foot">
        <NavLink to="/" className="sidebar__site"><Globe size={17} /> Back to website</NavLink>
        <div className="sidebar__user">
          <span className="avatar avatar--sm">{initials(user.name)}</span>
          <div><strong>{user.organization || user.name}</strong><span>{ROLE_LABEL[user.role]}</span></div>
        </div>
        <button className="sidebar__logout" onClick={logout}><LogOut size={17} /> Logout</button>
      </div>
    </aside>
  );
}
