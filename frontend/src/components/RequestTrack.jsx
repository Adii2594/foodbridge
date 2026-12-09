const STEPS = [["pending", "Requested"], ["accepted", "Accepted"], ["ready_for_pickup", "Ready"], ["collected", "Collected"], ["completed", "Completed"]];

export default function RequestTrack({ status }) {
  if (status === "rejected" || status === "cancelled") return null;
  const current = STEPS.findIndex(([key]) => key === status);
  return (
    <ol className="track" aria-label="Request progress">
      {STEPS.map(([key, label], i) => <li key={key} className={i <= current ? "is-done" : ""}>{label}</li>)}
    </ol>
  );
}
