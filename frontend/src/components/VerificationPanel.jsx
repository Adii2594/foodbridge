import { useRef, useState } from "react";
import { ExternalLink, ShieldCheck, Upload } from "lucide-react";
import useAsync from "../hooks/useAsync";
import Alert from "./Alert";
import DocLink from "./DocLink";
import StatusBadge from "./StatusBadge";
import { useAuth } from "../context/AuthContext";
import { verificationService } from "../services";
import { getErrorMessage, uploadFile } from "../services/api";
import { DOC_LABEL, FOSCOS_URL } from "../utils/constants";
import { formatDateTime } from "../utils/format";

const DOCS = {
  donor: [["fssai_certificate", true]],
  ngo: [["ngo_registration_certificate", true], ["cert_12a", false], ["cert_80g", false], ["rep_id", false]],
};

export default function VerificationPanel() {
  const { user, refresh } = useAuth();
  const { data: history, reload } = useAsync(verificationService.mine);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState({ tone: "", text: "" });
  const inputs = useRef({});
  const docs = Object.fromEntries((user.documents || []).map((d) => [d.docType, d]));
  const status = user.verificationStatus;
  const canSubmit = ["not_submitted", "rejected", "needs_info"].includes(status);
  const last = (history || [])[0];

  async function upload(type, file) {
    if (!file) return;
    setBusy(type);
    setMsg({ tone: "", text: "" });
    try { await uploadFile(type, file); await refresh(); setMsg({ tone: "success", text: `${DOC_LABEL[type]} uploaded.` }); }
    catch (e) { setMsg({ tone: "error", text: getErrorMessage(e) }); }
    finally { setBusy(""); }
  }

  async function submit() {
    setBusy("submit");
    setMsg({ tone: "", text: "" });
    try { await verificationService.submit(); await refresh(); await reload(); setMsg({ tone: "success", text: "Submitted. An admin will review your documents." }); }
    catch (e) { setMsg({ tone: "error", text: getErrorMessage(e) }); }
    finally { setBusy(""); }
  }

  return (
    <section className="card">
      <div className="panel__head"><h2><ShieldCheck size={20} className="inline-icon" /> Verification</h2><StatusBadge status={status} /></div>
      {user.role === "donor" && <p className="muted">Entering an FSSAI number doesn't verify it. An admin reviews your certificate, and may cross-check it on the official <a href={FOSCOS_URL} target="_blank" rel="noreferrer">FSSAI FoSCoS portal <ExternalLink size={12} /></a>. FoodBridge isn't connected to FSSAI systems.</p>}
      {msg.text && <Alert tone={msg.tone} className="mb">{msg.text}</Alert>}
      {last && ["rejected", "needs_info"].includes(status) && last.reviewNotes && <Alert tone="warning" className="mb"><strong>Admin note:</strong> {last.reviewNotes}</Alert>}

      <ul className="rows">
        {DOCS[user.role].map(([type, required]) => (
          <li key={type}>
            <div><strong>{DOC_LABEL[type]}{required ? "" : " (optional)"}</strong>{docs[type] ? <DocLink doc={docs[type]} /> : <span>Not uploaded</span>}</div>
            {["pending", "approved"].includes(status) ? null : (
              <>
                <input ref={(el) => (inputs.current[type] = el)} type="file" hidden accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => upload(type, e.target.files?.[0])} />
                <button className="btn btn--ghost btn--sm" disabled={busy === type} onClick={() => inputs.current[type]?.click()}><Upload size={15} /> {docs[type] ? "Replace" : "Upload"}</button>
              </>
            )}
          </li>
        ))}
      </ul>

      {canSubmit && <button className="btn btn--primary mt" disabled={busy === "submit" || !docs[DOCS[user.role][0][0]]} onClick={submit}>{busy === "submit" ? "Submitting…" : "Submit for verification"}</button>}

      {history?.length > 0 && (
        <details className="mt"><summary>Verification history ({history.length})</summary>
          <ul className="rows">{history.map((h) => <li key={h.id}><div><strong>{formatDateTime(h.createdAt)}</strong><span>{h.reviewNotes || "No notes"}</span></div><StatusBadge status={h.status} /></li>)}</ul>
        </details>
      )}
    </section>
  );
}
