import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Logo light />
          <p className="footer__blurb">Connecting surplus food with the people who need it, before it goes to waste.</p>
        </div>
        <div>
          <h4>Explore</h4>
          <a href="/#about">About</a>
          <a href="/#how">How it works</a>
          <Link to="/app/donations">Donations</Link>
        </div>
        <div>
          <h4>Join</h4>
          <Link to="/register?role=donor">Donate food</Link>
          <Link to="/register?role=ngo">Register your NGO</Link>
          <Link to="/login">Login</Link>
        </div>
        <div>
          <h4>Contact</h4>
          <p><Mail size={15} /> hello@foodbridge.example</p>
          <p><Phone size={15} /> +00 000 000 0000</p>
          <p><MapPin size={15} /> Your city, Your country</p>
        </div>
      </div>
      <div className="container footer__legal">© {new Date().getFullYear()} FoodBridge. Contact details above are placeholders.</div>
    </footer>
  );
}
