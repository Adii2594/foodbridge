import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";
import EmptyState from "../../components/EmptyState";

export default function NotFound() {
  return (
    <div className="container section">
      <EmptyState icon={SearchX} title="Page not found" text="That page doesn't exist or has moved." action={<Link to="/" className="btn btn--primary">Back to home</Link>} />
    </div>
  );
}
