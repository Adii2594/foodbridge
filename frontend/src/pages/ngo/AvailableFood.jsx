import { useMemo, useState } from "react";
import { Clock, Eye, HandHeart, MapPin, PackageOpen, Search, ShieldCheck, Store } from "lucide-react";
import Alert from "../../components/Alert";
import DonationInfo from "../../components/DonationInfo";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import Field from "../../components/Field";
import { CardSkeletons } from "../../components/Loading";
import Modal from "../../components/Modal";
import SecureImage from "../../components/SecureImage";
import VerificationNotice from "../../components/VerificationNotice";
import useAsync from "../../hooks/useAsync";
import { useAuth } from "../../context/AuthContext";
import { donationService, requestService } from "../../services";
import { getErrorMessage } from "../../services/api";
import { FOOD_CATEGORIES, labelOf } from "../../utils/constants";
import { formatQty, timeLeft } from "../../utils/format";

export default function AvailableFood() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(donationService.list);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [diet, setDiet] = useState("all");
  const [view, setView] = useState(null);
  const [asking, setAsking] = useState(null);
  const [notice, setNotice] = useState("");
  const verified = user.verificationStatus === "approved";

  const items = useMemo(() => (data || []).filter((d) => (category === "all" || d.foodCategory === category) && (diet === "all" || d.dietType === diet)
    && (!q.trim() || [d.foodType, d.donorName, d.pickupAddress].join(" ").toLowerCase().includes(q.trim().toLowerCase()))), [data, q, category, diet]);

  return (
    <>
      <header className="page-head"><div><h1>Available food</h1><p className="muted">Screened and released by admins. Always inspect food yourself on collection.</p></div></header>
      <VerificationNotice user={user} />
      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      <div className="toolbar">
        <div className="search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search food, donor or place" aria-label="Search" /></div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category"><option value="all">All categories</option>{FOOD_CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select value={diet} onChange={(e) => setDiet(e.target.value)} aria-label="Diet"><option value="all">Veg and non-veg</option><option value="veg">Vegetarian</option><option value="non_veg">Non-vegetarian</option></select>
      </div>

      {loading ? <CardSkeletons /> : error ? <ErrorState message={error} onRetry={reload} /> : items.length === 0 ? (
        <EmptyState icon={PackageOpen} title={data.length ? "No matches" : "No food available right now"} text={data.length ? "Try clearing the filters." : "Released donations appear here as soon as they're approved."} />
      ) : (
        <div className="grid grid--cards">{items.map((d) => {
          const left = timeLeft(d.expiresAt);
          return (
            <article key={d.id} className="card donation">
              <SecureImage docId={d.imageId} alt={`Photo of ${d.foodType}`} className="donation__img" />
              <div className="donation__top"><span className="chip">{labelOf(FOOD_CATEGORIES, d.foodCategory)}</span>
                <span className={`badge badge--${left.level === "ok" ? "green" : left.level === "soon" ? "orange" : "red"}`}><Clock size={13} /> {left.text}</span></div>
              <h3>{d.foodType}</h3>
              <p className="donation__donor"><Store size={14} /> {d.donorName}{d.donorVerification === "approved" && <ShieldCheck size={14} className="ok-icon" title="Verified donor" />}</p>
              <p className="donation__qty"><strong>{formatQty(d.quantity)}</strong> {d.unit}{d.mealsCount ? ` · ${d.mealsCount} meals` : ""} · {d.dietType === "veg" ? "Veg" : "Non-veg"}</p>
              <p className="donation__meta"><MapPin size={14} /> {d.pickupAddress}</p>
              <div className="donation__actions">
                <button className="btn btn--ghost btn--sm" onClick={() => setView(d)}><Eye size={15} /> Details</button>
                <button className="btn btn--accent btn--sm" disabled={!verified} title={verified ? "" : "Available once an admin verifies your NGO"} onClick={() => setAsking(d)}><HandHeart size={15} /> Request</button>
              </div>
            </article>
          );
        })}</div>
      )}

      {view && <Modal title={view.foodType} onClose={() => setView(null)}><DonationInfo d={view} /></Modal>}
      {asking && <RequestModal d={asking} onClose={() => setAsking(null)} onDone={(m) => { setAsking(null); setNotice(m); reload(); }} />}
    </>
  );
}

function RequestModal({ d, onClose, onDone }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function send() {
    setSaving(true); setError("");
    try { await requestService.create(d.id, message); onDone(`Request sent to ${d.donorName}. Track it under My Requests.`); }
    catch (e) { setError(getErrorMessage(e)); setSaving(false); }
  }
  return (
    <Modal title={`Request ${d.foodType}`} onClose={onClose}>
      <div className="form">
        <p>You're requesting the whole donation ({formatQty(d.quantity)} {d.unit}). The donor chooses one NGO. You'll inspect the food in person at pickup.</p>
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Message to the donor (optional)" htmlFor="rq-msg"><textarea id="rq-msg" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="When can you collect? Who will come?" /></Field>
        <button className="btn btn--accent btn--block" disabled={saving} onClick={send}>{saving ? "Sending…" : "Send request"}</button>
      </div>
    </Modal>
  );
}
