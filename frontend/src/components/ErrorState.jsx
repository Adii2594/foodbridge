import { RefreshCw, WifiOff } from "lucide-react";

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="state state--error" role="alert">
      <span className="state__icon"><WifiOff size={26} /></span>
      <h3>We couldn't load this</h3>
      <p>{message}</p>
      {onRetry && <button className="btn btn--ghost" onClick={onRetry}><RefreshCw size={16} /> Try again</button>}
    </div>
  );
}
