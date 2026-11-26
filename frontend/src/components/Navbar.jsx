import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";
import { homePathFor, useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Logo />
        <button className="navbar__toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={`navbar__links ${open ? "is-open" : ""}`}>
          <NavLink to="/" end onClick={close}>Home</NavLink>
          <a href="/#about" onClick={close}>About</a>
          <a href="/#how" onClick={close}>How it works</a>
          <NavLink to="/app/donations" onClick={close}>Donations</NavLink>
          {user ? (
            <Link to={homePathFor(user)} className="btn btn--primary btn--sm" onClick={close}>Dashboard</Link>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>Login</NavLink>
              <Link to="/register" className="btn btn--primary btn--sm" onClick={close}>Get started</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
