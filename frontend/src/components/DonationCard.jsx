import { Clock, Eye, HandHeart, MapPin, Store, X } from "lucide-react";
import StatusBadge from "./StatusBadge";
import { formatQty, timeLeft } from "../utils/format";

export default function DonationCard({ donation: d, role, canRequest, onDetails, onRequest, onCancel }) {
  const left = timeLeft(d.expiresAt);
  const live = d.status === "available";
  const pct = Math.max(0, Math.min(100, (d.remaining / d.quantity) * 100));

  return (
    <article className="card donation">
      <div className="donation__top">
        <span className="chip">{d.unit}</span>
        {live ? <span className={`badge badge--${left.level === "ok" ? "green" : left.level === "soon" ? "orange" : "red"}`}><Clock size={13} /> {left.text}</span>
              : <StatusBadge status={d.status} />}
      </div>
      <h3>{d.foodType}</h3>
      <p className="donation__donor"><Store size={14} /> {d.donorName}</p>

      <div className="meter" aria-label={`${pct.toFixed(0)}% still available`}><span style={{ width: `${pct}%` }} /></div>
      <p className="donation__qty"><strong>{formatQty(d.remaining)}</strong> of {formatQty(d.quantity)} {d.unit} left</p>
      <p className="donation__meta"><MapPin size={14} /> {d.pickupAddress}</p>

      <div className="donation__actions">
        <button className="btn btn--ghost btn--sm" onClick={() => onDetails(d)}><Eye size={15} /> Details</button>
        {role === "ngo" && live && (
          <button className="btn btn--accent btn--sm" disabled={!canRequest} onClick={() => onRequest(d)}
            title={canRequest ? "" : "Available once an admin verifies your NGO"}>
            <HandHeart size={15} /> Request
          </button>
        )}
        {role === "donor" && live && (
          <button className="btn btn--ghost btn--sm btn--danger" onClick={() => onCancel(d)}><X size={15} /> Cancel</button>
        )}
      </div>
    </article>
  );
}
