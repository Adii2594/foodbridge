import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Building2, Clock4, HandHeart, History, ListPlus, PackageCheck, Recycle, Search, Users, Utensils } from "lucide-react";
import HeroIllustration from "../components/HeroIllustration";
import { homePathFor, useAuth } from "../context/AuthContext";

// Illustrative numbers: the backend has no public statistics endpoint yet.
const DEMO_STATS = [
  { icon: Utensils, value: "12,480", label: "Meals rescued" },
  { icon: PackageCheck, value: "1,350", label: "Donations shared" },
  { icon: Building2, value: "86", label: "Partner NGOs" },
  { icon: Users, value: "9,200", label: "People fed" },
];

const STEPS = [
  { icon: ListPlus, title: "List surplus food", text: "Restaurants and donors add what's left: quantity, pickup address and a safe-until time." },
  { icon: Search, title: "NGOs find and request", text: "Verified NGOs browse live listings and request the amount they can collect." },
  { icon: HandHeart, title: "Accept and collect", text: "The donor accepts, the NGO picks the food up before it expires." },
  { icon: History, title: "Confirm and track", text: "The donor confirms the handover and both sides keep a clear history." },
];

const BENEFITS = [
  { icon: Recycle, title: "Less waste", text: "Good food finds a home instead of a bin." },
  { icon: BadgeCheck, title: "Verified NGOs", text: "Admins approve every NGO before it can request food." },
  { icon: Clock4, title: "Expiry-aware", text: "Countdowns show what's urgent, and expired listings close automatically." },
  { icon: PackageCheck, title: "Partial pickups", text: "Several NGOs can share one large donation without over-claiming." },
];

export default function Home() {
  const { user } = useAuth();
  const donateTo = !user ? "/register?role=donor" : user.role === "donor" ? "/app/donations/new" : homePathFor(user);
  const findTo = !user ? "/register?role=ngo" : "/app/donations";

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
          <div key={label} className="stats__item">
            <Icon size={22} />
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
        <p className="stats__note">Illustrative figures. Live numbers will appear once the platform has real activity.</p>
      </section>

      <section id="about" className="section">
        <div className="container about">
          <div>
            <span className="eyebrow">About FoodBridge</span>
            <h2>One simple bridge between surplus and need.</h2>
          </div>
          <div className="about__text">
            <p>Every day, kitchens prepare more than they sell while shelters and community kitchens struggle to feed people. The food exists. The coordination doesn't.</p>
            <p>FoodBridge gives donors a fast way to list what's left, gives verified NGOs a live view of what's nearby and safe, and keeps both sides in sync until the food is handed over.</p>
          </div>
        </div>
      </section>

      <section id="how" className="section section--tint">
        <div className="container">
          <span className="eyebrow">How it works</span>
          <h2>From surplus to plate in four steps</h2>
          <div className="steps">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <div key={title} className="card step">
                <span className="step__num">{i + 1}</span>
                <span className="step__icon"><Icon size={22} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <span className="eyebrow">Why FoodBridge</span>
          <h2>Built for trust and speed</h2>
          <div className="benefits">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="benefit">
                <span className="benefit__icon"><Icon size={22} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container">
        <div className="cta-band">
          <h2>Ready to make surplus food count?</h2>
          <p>Join as a donor or register your NGO. It takes about two minutes.</p>
          <div className="hero__cta">
            <Link to="/register?role=donor" className="btn btn--accent btn--lg">Join as a donor</Link>
            <Link to="/register?role=ngo" className="btn btn--light btn--lg">Register your NGO</Link>
          </div>
        </div>
      </section>
    </>
  );
}
