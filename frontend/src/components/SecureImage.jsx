import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { fetchBlob } from "../services/api";

export default function SecureImage({ docId, alt, className = "" }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!docId) return undefined;
    let url;
    let alive = true;
    fetchBlob(docId)
      .then((blob) => { if (alive) { url = URL.createObjectURL(blob); setSrc(url); } })
      .catch(() => alive && setFailed(true));
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [docId]);

  if (!docId || failed) return <div className={`img-placeholder ${className}`}><ImageOff size={22} /><span>No photo</span></div>;
  if (!src) return <div className={`img-placeholder skeleton ${className}`} />;
  return <img src={src} alt={alt} className={className} />;
}
