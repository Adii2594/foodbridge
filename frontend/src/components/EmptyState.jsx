export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="state">
      {Icon && <span className="state__icon"><Icon size={26} /></span>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}
