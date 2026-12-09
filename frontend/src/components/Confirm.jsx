import { useState } from "react";
import Modal from "./Modal";
import Alert from "./Alert";
import { getErrorMessage } from "../services/api";

// Confirmation dialog for important actions; optionally collects a written reason
export default function Confirm({ title, text, confirmLabel = "Confirm", danger = false, reasonLabel, minReason = 5, onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function go() {
    if (reasonLabel && reason.trim().length < minReason) return setError(`Please add a short reason (at least ${minReason} characters).`);
    setBusy(true);
    try { await onConfirm(reason.trim()); }
    catch (e) { setError(e.response ? getErrorMessage(e) : e.message || "That didn't work."); setBusy(false); }
  }

  return (
    <Modal title={title} onClose={onCancel}>
      <div className="form">
        {text && <p>{text}</p>}
        {reasonLabel && (
          <div className="field">
            <label htmlFor="confirm-reason">{reasonLabel}</label>
            <textarea id="confirm-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        )}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="form__actions">
          <button className="btn btn--ghost" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={`btn ${danger ? "btn--danger-solid" : "btn--primary"}`} onClick={go} disabled={busy}>{busy ? "Working…" : confirmLabel}</button>
        </div>
      </div>
    </Modal>
  );
}
