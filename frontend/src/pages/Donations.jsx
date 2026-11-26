import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { PackageOpen, Plus, Search } from "lucide-react";
import useAsync from "../hooks/useAsync";
import { useAuth } from "../context/AuthContext";
import { donationService } from "../services/donationService";
import { requestService } from "../services/requestService";
import { getErrorMessage } from "../services/api";
import DonationCard from "../components/DonationCard";
import Modal from "../components/Modal";
import Field from "../components/Field";
import Alert from "../components/Alert";
import StatusBadge from "../components/StatusBadge";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import { CardSkeletons } from "../components/Loading";
import { formatDateTime, formatQty } from "../utils/format";

const SORTERS = {
  expiry: (a, b) => new Date(a.expiresAt) - new Date(b.expiresAt),
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  quantity: (a, b) => b.remaining - a.remaining,
};

export default function Donations() {
  const { user } = useAuth();
  const location = useLocation();
  const isDonor = user.role === "donor";
  const { data, loading, error, reload } = useAsync(donationService.list);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [unit, setUnit] = useState("all");
  const [sort, setSort] = useState("expiry");
  const [details, setDetails] = useState(null);
  const [requesting, setRequesting] = useState(null);
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [actionError, setActionError] = useState("");

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || [])
      .filter((d) => !q || [d.foodType, d.pickupAddress, d.donorName, d.description].join(" ").toLowerCase().includes(q))
      .filter((d) => status === "all" || d.status === status)
      .filter((d) => unit === "all" || d.unit === unit)
      .sort(SORTERS[sort]);
  }, [data, query, status, unit, sort]);

  async function cancel(d) {
    if (!window.confirm(`Cancel "${d.foodType}"? Pending requests will be rejected.`)) return;
    setActionError("");
    try { await donationService.cancel(d.id); setNotice("Donation cancelled."); reload(); }
    catch (err) { setActionError(getErrorMessage(err)); }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{isDonor ? "My donations" : "Find food"}</h1>
          <p className="muted">{isDonor ? "Everything you've listed, with live availability." : "Live listings from donors. Soonest-expiring food is shown first."}</p>
        </div>
        {isDonor && <Link to="/app/donations/new" className="btn btn--primary"><Plus size={18} /> Add donation</Link>}
      </header>

      {user.role === "ngo" && !user.verified && <Alert tone="warning" className="mb">Your NGO is awaiting admin verification. You can browse, but requesting food unlocks once you're approved.</Alert>}
      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      {actionError && <Alert tone="error" className="mb">{actionError}</Alert>}

      <div className="toolbar">
        <div className="search">
          <Search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search food, place or donor" aria-label="Search donations" />
        </div>
        {isDonor && (
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            {["available", "claimed", "completed", "expired", "cancelled"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
          </select>
        )}
        <select value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Filter by unit">
          <option value="all">All units</option>
          {["meals", "kg", "packets", "litres"].map((u) => <option key={u}>{u}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="expiry">Expiring soonest</option>
          <option value="newest">Newest first</option>
          <option value="quantity">Largest quantity</option>
        </select>
      </div>

      {loading ? <CardSkeletons /> : error ? <ErrorState message={error} onRetry={reload} /> : items.length === 0 ? (
        <EmptyState icon={PackageOpen}
          title={data?.length ? "No matches" : isDonor ? "You haven't listed any food yet" : "No food available right now"}
          text={data?.length ? "Try a different search or clear the filters." : isDonor ? "List surplus food and verified NGOs can start requesting it." : "New listings appear here as soon as donors add them."}
          action={isDonor && !data?.length && <Link to="/app/donations/new" className="btn btn--primary"><Plus size={18} /> Add donation</Link>} />
      ) : (
        <div className="grid grid--cards">
          {items.map((d) => (
            <DonationCard key={d.id} donation={d} role={user.role} canRequest={user.verified}
              onDetails={setDetails} onRequest={setRequesting} onCancel={cancel} />
          ))}
        </div>
      )}

      {details && (
        <Modal title={details.foodType} onClose={() => setDetails(null)}>
          <dl className="details">
            <div><dt>Status</dt><dd><StatusBadge status={details.status} /></dd></div>
            <div><dt>Donor</dt><dd>{details.donorName}</dd></div>
            <div><dt>Quantity</dt><dd>{formatQty(details.remaining)} of {formatQty(details.quantity)} {details.unit} left</dd></div>
            <div><dt>Safe until</dt><dd>{formatDateTime(details.expiresAt)}</dd></div>
            <div><dt>Pickup address</dt><dd>{details.pickupAddress}</dd></div>
            <div><dt>Notes</dt><dd>{details.description || "None"}</dd></div>
          </dl>
        </Modal>
      )}

      {requesting && (
        <RequestModal donation={requesting} onClose={() => setRequesting(null)}
          onDone={(msg) => { setRequesting(null); setNotice(msg); reload(); }} />
      )}
    </>
  );
}

function RequestModal({ donation: d, onClose, onDone }) {
  const [quantity, setQuantity] = useState(String(d.remaining));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const qty = Number(quantity);
    if (!(qty > 0) || qty > d.remaining) return setError(`Enter a quantity between 0 and ${formatQty(d.remaining)}.`);
    setSaving(true);
    setError("");
    try {
      await requestService.create(d.id, { quantity: qty, message: message.trim() });
      onDone(`Request sent to ${d.donorName}. Track it under My requests.`);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={`Request ${d.foodType}`} onClose={onClose}>
      <form onSubmit={submit} className="form" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <Field label={`Quantity (${d.unit})`} htmlFor="req-qty" hint={`Up to ${formatQty(d.remaining)} ${d.unit} available`}>
          <input id="req-qty" type="number" min="0" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </Field>
        <Field label="Message to the donor (optional)" htmlFor="req-msg">
          <textarea id="req-msg" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="When can you collect? Who will pick up?" />
        </Field>
        <button className="btn btn--accent btn--block" disabled={saving}>{saving ? "Sending…" : "Send request"}</button>
      </form>
    </Modal>
  );
}
