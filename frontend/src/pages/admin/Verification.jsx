import { useState } from "react";
import { ExternalLink, FileCheck2 } from "lucide-react";
import Alert from "../../components/Alert";
import Confirm from "../../components/Confirm";
import DocLink from "../../components/DocLink";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { CardSkeletons } from "../../components/Loading";
import StatusBadge from "../../components/StatusBadge";
import useAsync from "../../hooks/useAsync";
import { verificationService } from "../../services";
import { formatDateTime } from "../../utils/format";

export default function Verification({ kind }) {
  const [tab, setTab] = useState("pending");
  const { data, loading, error, reload } = useAsync(() => verificationService.adminList({ kind, status: tab === "pending" ? "pending" : undefined }), [kind, tab]);
  const [notice, setNotice] = useState("");
  const isDonor = kind === "donor_fssai";

  return (
    <>
      <header className="page-head"><div><h1>{isDonor ? "Donor verification" : "NGO verification"}</h1>
        <p className="muted">{isDonor ? "Review FSSAI documents. A number alone is never enough." : "Review registration documents before an NGO can request food."}</p></div></header>
      {notice && <Alert tone="success" className="mb">{notice}</Alert>}
      <div className="tabs" role="tablist">{[["pending", "Pending"], ["all", "All submissions"]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "is-active" : ""} onClick={() => setTab(k)}>{l}</button>)}</div>
      {loading ? <CardSkeletons count={2} /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? (
        <EmptyState icon={FileCheck2} title={tab === "pending" ? "Nothing waiting" : "No submissions yet"} text="Submissions appear here when partners upload their documents." />
      ) : <div className="stack">{data.map((v) => <Item key={v.id} v={v} isDonor={isDonor} onDone={(m) => { setNotice(m); reload(); }} />)}</div>}
    </>
  );
}

function Item({ v, isDonor, onDone }) {
  const [reviewed, setReviewed] = useState(false);
  const [foscos, setFoscos] = useState(false);
  const [notes, setNotes] = useState("");
  const [confirm, setConfirm] = useState(null);
  const open = v.status === "pending";
  const p = v.profile || {};
  const verbs = { approve: "Approve", reject: "Reject", needs_info: "Request more information" };

  return (
    <article className="card">
      <div className="request__head"><h3>{v.user.organization || v.user.name}</h3><StatusBadge status={v.status} /></div>
      <p className="muted">{v.user.name} · {v.user.email} · {v.user.phone} · submitted {formatDateTime(v.createdAt)}</p>
      <dl className="details mt">
        <div><dt>{isDonor ? "FSSAI number" : "Registration number"}</dt><dd>{v.submittedData.number}</dd></div>
        {isDonor ? <><div><dt>Donor type</dt><dd>{p.donorType}</dd></div><div><dt>Business address</dt><dd>{p.businessAddress || "–"}</dd></div></> : <><div><dt>Organization type</dt><dd>{p.orgType}</dd></div><div><dt>Representative</dt><dd>{p.repName}, {p.repDesignation} · {p.repMobile}</dd></div></>}
        <div><dt>Location</dt><dd>{[p.city, p.state, p.pinCode].filter(Boolean).join(", ")}</dd></div>
        <div><dt>Documents</dt><dd><div className="doc-list">{v.documents.map((d) => <DocLink key={d.id} doc={d} />)}</div></dd></div>
      </dl>
      {isDonor && <p className="muted mt">You can cross-check the number on the official <a href={v.foscosUrl} target="_blank" rel="noreferrer">FSSAI FoSCoS portal <ExternalLink size={12} /></a>. FoodBridge has no direct FSSAI integration, so this is a manual check.</p>}
      {v.history.length > 1 && <details className="mt"><summary>History ({v.history.length} submissions)</summary><ul className="rows">{v.history.map((h) => <li key={h.id}><div><strong>{formatDateTime(h.createdAt)}</strong><span>{h.reviewNotes || "No notes"}</span></div><StatusBadge status={h.status} /></li>)}</ul></details>}

      {open ? (
        <div className="form mt">
          <label className="check"><input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} /> I have reviewed the uploaded documents</label>
          {isDonor && <label className="check"><input type="checkbox" checked={foscos} onChange={(e) => setFoscos(e.target.checked)} /> I cross-checked the number on FoSCoS (optional)</label>}
          <div className="field"><label htmlFor={`n-${v.id}`}>Notes (required to reject or ask for more)</label><textarea id={`n-${v.id}`} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
          <div className="form__actions">
            <button className="btn btn--ghost btn--danger" onClick={() => setConfirm("reject")}>Reject</button>
            <button className="btn btn--ghost" onClick={() => setConfirm("needs_info")}>Request more information</button>
            <button className="btn btn--primary" onClick={() => setConfirm("approve")}>Approve</button>
          </div>
        </div>
      ) : v.reviewNotes && <p className="notice-box"><strong>Decision note:</strong> {v.reviewNotes}</p>}

      {confirm && <Confirm title={`${verbs[confirm]}?`} text={confirm === "approve" ? "This marks the partner as verified. You are confirming you reviewed their documents." : "The partner will be notified with your note."}
        confirmLabel={verbs[confirm]} danger={confirm === "reject"} onCancel={() => setConfirm(null)}
        onConfirm={async () => { await verificationService.review(v.id, { decision: confirm, notes, documentReviewed: reviewed, foscosChecked: foscos }); setConfirm(null); onDone(`${verbs[confirm]}: done.`); }} />}
    </article>
  );
}
