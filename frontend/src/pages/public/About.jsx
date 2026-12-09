import { Link } from "react-router-dom";
import { Building2, HeartHandshake, ShieldCheck, Store } from "lucide-react";

const AUDIENCES = [
  { icon: Store, title: "Food donors", text: "Restaurants, hotels, caterers, food shops and individuals with safe, surplus food that would otherwise be wasted." },
  { icon: Building2, title: "NGOs", text: "Registered organizations that collect and distribute food to people who need it, once an admin has verified their documents." },
  { icon: ShieldCheck, title: "Administrators", text: "A review team that verifies partners, screens every donation and handles feedback and complaints." },
];

export default function About() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">About Us</span>
          <h1>One simple bridge between surplus and need.</h1>
          <p>Every day, kitchens prepare more than they sell while community kitchens struggle to feed people. The food exists. The coordination doesn't.</p>
        </div>
      </section>

      <section className="section">
        <div className="container about">
          <div><h2>What we do</h2></div>
          <div className="about__text">
            <p>FoodBridge gives donors a fast way to list surplus food, gives verified NGOs a live view of what is available, and keeps both sides in step until the food is handed over.</p>
            <p>Because food safety matters more than speed, each donation passes through three checkpoints: the donor's detailed safety declaration, an admin's screening, and the NGO's own inspection at pickup.</p>
          </div>
        </div>
      </section>

      <section className="section section--tint">
        <div className="container">
          <span className="eyebrow">Who it's for</span>
          <h2>Three roles, one goal</h2>
          <div className="steps">
            {AUDIENCES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card step"><span className="step__icon"><Icon size={22} /></span><h3>{title}</h3><p>{text}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container about">
          <div><span className="eyebrow">Our commitments</span><h2>Honest about food safety</h2></div>
          <div className="about__text">
            <p><HeartHandshake size={18} className="inline-icon" /> Admin approval is a screening step, not a guarantee. FoodBridge never certifies food as safe, and a photograph can't prove that food is safe to eat.</p>
            <p>A donor's reliability score summarises their track record only. Every individual donation is screened on its own, and NGOs inspect food in person before accepting it.</p>
            <p>Food that has been stored unsafely, is poorly packaged or lacks required information is not accepted onto the platform.</p>
            <Link to="/how-it-works" className="btn btn--primary">See how it works</Link>
          </div>
        </div>
      </section>
    </>
  );
}
