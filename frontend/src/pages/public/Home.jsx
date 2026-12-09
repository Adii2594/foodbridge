import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Building2, Clock4, PackageCheck, Recycle, ShieldCheck, Users, Utensils } from "lucide-react";
import HeroIllustration from "../../components/HeroIllustration";
import { homePathFor, useAuth } from "../../context/AuthContext";

// Illustrative numbers: the backend has no public statistics endpoint yet.
const DEMO_STATS = [
  { icon: Utensils, value: "12,480", label: "Meals rescued" }, { icon: PackageCheck, value: "1,350", label: "Donations shared" },
  { icon: Building2, value: "86", label: "Partner NGOs" }, { icon: Users, value: "9,200", label: "People fed" },
];
const BENEFITS = [
  { icon: Recycle, title: "Less waste", text: "Good food finds a home instead of a bin." },
  { icon: BadgeCheck, title: "Verified partners", text: "Admins review NGO and business documents before anyone can request or release food." },
  { icon: ShieldCheck, title: "Three safety checkpoints", text: "Every donation is screened on submission, reviewed by an admin and inspected at pickup." },
  { icon: Clock4, title: "Expiry-aware", text: "Use-by times and countdowns keep urgent food at the front." },
];

export default function Home() {
  const { user } = useAuth();
  const donateTo = !user ? "/signin?tab=register&role=donor" : user.role === "donor" ? "/donor/donate" : homePathFor(user);
  const findTo = !user ? "/signin?tab=register&role=ngo" : user.role === "ngo" ? "/ngo/available" : homePathFor(user);

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__copy">
            <span className="eyebrow">Food donation platform</span>
            <h1>Turn today's surplus into tonight's meal.</h1>
            <p>FoodBridge connects restaurants, hotels and food donors with verified NGOs, so food that would be thrown away reaches people who need it.</p>
            <div className="hero__cta">
              <Link to={donateTo} className="btn btn--primary btn--lg">Donate Food <ArrowRight size={18} /></Link>
              <Link to={findTo} className="btn btn--ghost btn--lg">Find Food</Link>
            </div>
          </div>
          <div className="hero__visual">
            <HeroIllustration />
            <div className="float-chip float-chip--a"><Utensils size={16} /> 40 meals matched</div>
            <div className="float-chip float-chip--b"><Clock4 size={16} /> Pickup in 2h</div>
          </div>
        </div>
      </section>

      <section className="container stats" aria-label="Platform statistics">
        {DEMO_STATS.map(({ icon: Icon, value, label }) => (
          <div key={label} className="stats__item"><Icon size={22} /><strong>{value}</strong><span>{label}</span></div>
        ))}
        <p className="stats__note">Illustrative figures. Live numbers will appear once the platform has real activity.</p>
      </section>

      <section className="section">
        <div className="container">
          <span className="eyebrow">Why FoodBridge</span>
          <h2>Built for trust and speed</h2>
          <div className="benefits">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="benefit"><span className="benefit__icon"><Icon size={22} /></span><h3>{title}</h3><p>{text}</p></div>
            ))}
          </div>
          <div className="hero__cta">
            <Link to="/how-it-works" className="btn btn--ghost">See how it works</Link>
            <Link to="/about" className="btn btn--ghost">About FoodBridge</Link>
          </div>
        </div>
      </section>

      <section className="container">
        <div className="cta-band">
          <h2>Ready to make surplus food count?</h2>
          <p>Join as a donor or register your NGO.</p>
          <div className="hero__cta">
            <Link to="/signin?tab=register&role=donor" className="btn btn--accent btn--lg">Join as a donor</Link>
            <Link to="/signin?tab=register&role=ngo" className="btn btn--light btn--lg">Register your NGO</Link>
          </div>
        </div>
      </section>
    </>
  );
}
