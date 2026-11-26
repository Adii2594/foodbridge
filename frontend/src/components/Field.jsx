// Label + control + error/hint wrapper used by every form
export default function Field({ label, htmlFor, error, hint, children }) {
  return (
    <div className={`field ${error ? "field--error" : ""}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p className="field__error" role="alert">{error}</p> : hint ? <p className="field__hint">{hint}</p> : null}
    </div>
  );
}
