import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { PageLoader } from "../../components/Loading";
import useAsync from "../../hooks/useAsync";
import { notificationService } from "../../services";
import { formatDateTime } from "../../utils/format";

export default function Notifications() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(notificationService.list);

  async function open(n) {
    if (!n.read) await notificationService.read(n.id).catch(() => {});
    if (n.link) navigate(n.link); else reload();
  }
  async function readAll() { await notificationService.readAll(); reload(); }

  return (
    <>
      <header className="page-head"><div><h1>Notifications</h1><p className="muted">Updates about your donations, requests and verification.</p></div>
        {data?.unread > 0 && <button className="btn btn--ghost" onClick={readAll}><CheckCheck size={16} /> Mark all read</button>}</header>
      {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : data.items.length === 0 ? (
        <EmptyState icon={Bell} title="You're all caught up" text="New updates will appear here." />
      ) : (
        <ul className="card notif">{data.items.map((n) => (
          <li key={n.id} className={n.read ? "" : "is-unread"}><button onClick={() => open(n)}><strong>{n.title}</strong>{n.body && <span>{n.body}</span>}<small>{formatDateTime(n.createdAt)}</small></button></li>
        ))}</ul>
      )}
    </>
  );
}
