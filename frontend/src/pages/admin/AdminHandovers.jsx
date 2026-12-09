import { Truck } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { CardSkeletons } from "../../components/Loading";
import StatusBadge from "../../components/StatusBadge";
import useAsync from "../../hooks/useAsync";
import { requestService } from "../../services";
import { formatDateTime, formatQty } from "../../utils/format";

export default function AdminHandovers() {
  const { data, loading, error, reload } = useAsync(requestService.handovers);
  return (
    <>
      <header className="page-head"><div><h1>Food handover tracking</h1><p className="muted">Pickup inspections recorded by NGOs.</p></div></header>
      {loading ? <CardSkeletons count={3} /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? <EmptyState icon={Truck} title="No handovers yet" text="Inspections appear here once NGOs collect food." /> : (
        <div className="stack">{data.map((h) => (
          <article key={h.id} className="card">
            <div className="request__head"><h3>{h.foodType}: {formatQty(h.quantity)} {h.unit}</h3><StatusBadge status={h.status} /></div>
            <p className="muted">{h.donorName} → {h.ngoName} · picked up {formatDateTime(h.pickupAt)}</p>
            <dl className="details mt">
              <div><dt>Packaging</dt><dd>{h.packagingCondition}</dd></div><div><dt>Appearance</dt><dd>{h.appearanceCondition}</dd></div>
              <div><dt>Storage / transport</dt><dd>{h.storageTransportCondition}</dd></div><div><dt>Label information</dt><dd>{h.labelInfoPresent ? "Present" : "Missing"}</dd></div>
              <div><dt>Decision</dt><dd>{h.decision}{h.rejectionReason ? `: ${h.rejectionReason}` : ""}</dd></div><div><dt>Remarks</dt><dd>{h.remarks || "–"}</dd></div>
            </dl>
          </article>
        ))}</div>
      )}
    </>
  );
}
