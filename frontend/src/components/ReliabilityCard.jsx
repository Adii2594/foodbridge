import { ShieldQuestion } from "lucide-react";

export default function ReliabilityCard({ data }) {
  if (!data) return null;
  return (
    <section className="card reliability">
      <div className="reliability__head">
        <div className="reliability__score"><strong>{data.score}</strong><span>/ 100</span></div>
        <div><h3>Donor reliability score</h3><p className="muted">{data.label}</p></div>
      </div>
      <ul className="reliability__rows">
        {data.breakdown.map((b) => (
          <li key={b.label}>
            <div><strong>{b.label}</strong><span>{b.note}</span></div>
            <span className="reliability__pts">{b.points} / {b.max}</span>
          </li>
        ))}
      </ul>
      <p className="reliability__note"><ShieldQuestion size={16} /> {data.disclaimer}</p>
    </section>
  );
}
