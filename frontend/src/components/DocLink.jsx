import { useState } from "react";
import { ExternalLink, FileText } from "lucide-react";
import { fetchBlob } from "../services/api";
import { DOC_LABEL } from "../utils/constants";

// Opens a protected document in a new tab (it needs the auth header, so it can't be a plain link)
export default function DocLink({ doc }) {
  const [busy, setBusy] = useState(false);
  async function open() {
    setBusy(true);
    try { window.open(URL.createObjectURL(await fetchBlob(doc.id)), "_blank", "noopener"); }
    catch { alert("Couldn't open this document."); }
    finally { setBusy(false); }
  }
  return (
    <button type="button" className="doc-link" onClick={open} disabled={busy}>
      <FileText size={16} /> {DOC_LABEL[doc.docType] || doc.docType} <small>{doc.name}</small> <ExternalLink size={14} />
    </button>
  );
}
