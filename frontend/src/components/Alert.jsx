import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";

const ICONS = { error: AlertCircle, success: CheckCircle2, info: Info, warning: TriangleAlert };

export default function Alert({ tone = "info", children, className = "" }) {
  const Icon = ICONS[tone];
  return (
    <div className={`alert alert--${tone} ${className}`} role={tone === "error" ? "alert" : "status"}>
      <Icon size={18} />
      <div>{children}</div>
    </div>
  );
}
