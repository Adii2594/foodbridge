import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "../components/Sidebar";
import Logo from "../components/Logo";
import { homePathFor, useAuth } from "../context/AuthContext";

export default function DashboardLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="shell">
      <Sidebar open={open} />
      {open && <div className="shell__scrim" onClick={() => setOpen(false)} />}
      <div className="shell__main">
        <header className="shell__top">
          <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <Logo to={homePathFor(user)} />
        </header>
        <main className="shell__content"><Outlet /></main>
      </div>
    </div>
  );
}
