import { Link } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container section">
      <EmptyState icon={SearchX} title="Page not found" text="That page doesn't exist or has moved."
        action={<Link to="/" className="btn btn--primary">Back to home</Link>} />
    </div>
  );
}
