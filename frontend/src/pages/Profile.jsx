import { Building2, LogOut, Mail, MapPin, Phone, ShieldCheck, ShieldAlert, FileBadge } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Alert from "../components/Alert";
import { initials } from "../utils/format";

const ROLE_LABEL = { donor: "Food donor", ngo: "NGO", admin: "Administrator" };

export default function Profile() {
  const { user, logout } = useAuth();
  const rows = [
    { icon: Mail, label: "Email", value: user.email },
    { icon: Building2, label: "Organization", value: user.organization },
    { icon: Phone, label: "Phone", value: user.phone },
    { icon: MapPin, label: "Address", value: user.address },
    ...(user.role === "ngo" ? [{ icon: FileBadge, label: "Registration number", value: user.registrationNo }] : []),
  ];

  return (
    <>
      <header className="page-head"><div><h1>Profile</h1><p className="muted">Your account details.</p></div></header>
      <section className="card profile">
        <span className="avatar">{initials(user.name)}</span>
        <div>
          <h2>{user.name}</h2>
          <p className="muted">{ROLE_LABEL[user.role]}</p>
          {user.role === "ngo" && (
            <span className={`badge badge--${user.verified ? "green" : "orange"}`}>
              {user.verified ? <><ShieldCheck size={13} /> Verified NGO</> : <><ShieldAlert size={13} /> Awaiting verification</>}
            </span>
          )}
        </div>
        <dl className="details profile__details">
          {rows.map(({ icon: Icon, label, value }) => (
            <div key={label}><dt><Icon size={15} /> {label}</dt><dd>{value || <span className="muted">Not provided</span>}</dd></div>
          ))}
        </dl>
      </section>
      <Alert tone="info" className="mt">Editing your profile isn't available yet. It needs a profile-update endpoint on the backend.</Alert>
      <button className="btn btn--ghost mt" onClick={logout}><LogOut size={17} /> Log out</button>
    </>
  );
}
