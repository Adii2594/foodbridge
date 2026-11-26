const STEPS = [["pending", "Pending"], ["accepted", "Accepted"], ["picked_up", "Picked up"], ["completed", "Completed"]];

export default function RequestTrack({ status }) {
  if (status === "rejected") return null;
  const current = STEPS.findIndex(([key]) => key === status);
  return (
    <ol className="track" aria-label="Request progress">
      {STEPS.map(([key, label], i) => (
        <li key={key} className={i <= current ? "is-done" : ""}>{label}</li>
      ))}
    </ol>
  );
}
