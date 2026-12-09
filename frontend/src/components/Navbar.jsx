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
        <nav className={`navbar__links ${open ? "is-open" : ""}`} aria-label="Main">
          <NavLink to="/" end onClick={close}>Home</NavLink>
          <NavLink to="/about" onClick={close}>About Us</NavLink>
          <NavLink to="/how-it-works" onClick={close}>How It Works</NavLink>
          <NavLink to="/contact" onClick={close}>Contact Us</NavLink>
          {user
            ? <Link to={homePathFor(user)} className="btn btn--primary btn--sm" onClick={close}>My dashboard</Link>
            : <Link to="/signin" className="btn btn--primary btn--sm" onClick={close}>Sign In</Link>}
        </nav>
      </div>
    </header>
  );
}
