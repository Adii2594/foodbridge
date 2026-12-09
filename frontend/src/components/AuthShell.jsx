import { HeartHandshake, ShieldCheck, Timer } from "lucide-react";
import Logo from "./Logo";

export default function AuthShell({ title, subtitle, children, wide = false }) {
  return (
    <div className="auth">
      <section className="auth__panel">
        <Logo light />
        <div>
          <h2>Good food shouldn't go to waste.</h2>
          <ul>
            <li><Timer size={18} /> List surplus food in under a minute</li>
            <li><ShieldCheck size={18} /> Only admin-verified NGOs can collect</li>
            <li><HeartHandshake size={18} /> Track every handover to the end</li>
          </ul>
        </div>
        <small>Reducing food waste, one meal at a time.</small>
      </section>
      <section className="auth__form">
        <div className={`auth__card ${wide ? "auth__card--wide" : ""}`}>
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
