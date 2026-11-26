import { Link } from "react-router-dom";
import { Leaf } from "lucide-react";

export default function Logo({ to = "/", light = false }) {
  return (
    <Link to={to} className={`logo ${light ? "logo--light" : ""}`} aria-label="FoodBridge home">
      <span className="logo__mark"><Leaf size={18} strokeWidth={2.4} /></span>
      <span>FoodBridge</span>
    </Link>
  );
}
