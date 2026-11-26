import { NavLink } from "react-router-dom";
import { ClipboardList, FilePlus2, Globe, HandHeart, LayoutDashboard, LogOut, PackageSearch, ShieldCheck, UserRound } from "lucide-react";
import Logo from "./Logo";
import { useAuth } from "../context/AuthContext";
import { initials } from "../utils/format";

const NAV = {
  donor: [
    { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/app/donations", label: "My donations", icon: PackageSearch, end: true },
    { to: "/app/donations/new", label: "Add donation", icon: FilePlus2 },
    { to: "/app/requests", label: "Requests", icon: ClipboardList },
    { to: "/app/profile", label: "Profile", icon: UserRound },
  ],
  ngo: [
    { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/app/donations", label: "Find food", icon: PackageSearch },
    { to: "/app/requests", label: "My requests", icon: HandHeart },
    { to: "/app/profile", label: "Profile", icon: UserRound },
  ],
  admin: [
    { to: "/app/admin", label: "NGO approvals", icon: ShieldCheck },
    { to: "/app/profile", label: "Profile", icon: UserRound },
  ],
};

export default function Sidebar({ open }) {
  const { user, logout } = useAuth();
  const roleLabel = { donor: "Food donor", ngo: "NGO", admin: "Administrator" }[user.role];

  return (
    <aside className={`sidebar ${open ? "is-open" : ""}`}>
      <Logo to="/app" light />
      <nav className="sidebar__nav" aria-label="Dashboard">
        {NAV[user.role].map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}><Icon size={19} /> {label}</NavLink>
        ))}
      </nav>
      <div className="sidebar__foot">
        <NavLink to="/" className="sidebar__site"><Globe size={17} /> Back to website</NavLink>
        <div className="sidebar__user">
          <span className="avatar avatar--sm">{initials(user.name)}</span>
          <div>
            <strong>{user.organization || user.name}</strong>
            <span>{roleLabel}</span>
          </div>
        </div>
        <button className="sidebar__logout" onClick={logout}><LogOut size={17} /> Log out</button>
      </div>
    </aside>
  );
}
