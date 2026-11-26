export default function SummaryCard({ icon: Icon, label, value, tone = "green" }) {
  return (
    <div className="card summary">
      <span className={`summary__icon summary__icon--${tone}`}><Icon size={22} /></span>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
