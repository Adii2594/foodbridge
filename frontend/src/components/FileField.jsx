import { useRef } from "react";
import { Paperclip, X } from "lucide-react";
import Field from "./Field";

// File input that keeps the chosen File in parent state; the upload happens after the account exists
export default function FileField({ id, label, file, onChange, accept = "application/pdf,image/jpeg,image/png,image/webp", error, hint, required }) {
  const ref = useRef(null);
  return (
    <Field label={`${label}${required ? "" : " (optional)"}`} htmlFor={id} error={error} hint={hint || "PDF, JPG, PNG or WebP"}>
      <div className="filefield">
        <input ref={ref} id={id} type="file" accept={accept} onChange={(e) => onChange(e.target.files?.[0] || null)} />
        {file && (
          <span className="filefield__chosen"><Paperclip size={14} /> {file.name}
            <button type="button" aria-label="Remove file" onClick={() => { onChange(null); if (ref.current) ref.current.value = ""; }}><X size={14} /></button>
          </span>
        )}
      </div>
    </Field>
  );
}
