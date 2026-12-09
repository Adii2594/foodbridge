import { Link } from "react-router-dom";
import { ClipboardCheck, FileCheck2, HandHeart, ListPlus, MessageSquareHeart, PackageCheck, Search, ShieldCheck } from "lucide-react";

const DONOR_STEPS = [
  { icon: FileCheck2, title: "Register and verify", text: "Business donors add their FSSAI details and certificate. An admin reviews them. Individual donors don't need a business licence." },
  { icon: ListPlus, title: "List the food with safety details", text: "Preparation and use-by times, storage method and temperature, packaging, allergens, handling notes and a photo of the actual food." },
  { icon: HandHeart, title: "Accept an NGO's request", text: "Verified NGOs request your food. You choose one, mark it ready, and confirm the handover once it's collected." },
];
const NGO_STEPS = [
  { icon: ShieldCheck, title: "Register and get verified", text: "Submit your registration certificate (and optional 12A / 80G). An admin approves your NGO before you can request food." },
  { icon: Search, title: "Browse and request", text: "See approved, in-date food with its full safety information and request what you can collect." },
  { icon: PackageCheck, title: "Inspect at pickup", text: "Record packaging, appearance, labels and storage. Accept the food, or reject it with a reason." },
  { icon: MessageSquareHeart, title: "Give feedback", text: "Rate the handover and report any food-quality concern for the admin to review." },
];
const STAGES = [
  ["1. Donor submission", "The donor declares preparation and use-by times, storage and temperature, packaging, allergens and handling, with a photo."],
  ["2. Admin review", "An admin checks that the information is complete and consistent, and can approve, reject, hold, or ask for more information."],
  ["3. NGO inspection at pickup", "The NGO inspects the food in person and records the result before accepting it."],
];

function Steps({ items }) {
  return (
    <div className="steps">
      {items.map(({ icon: Icon, title, text }, i) => (
        <div key={title} className="card step"><span className="step__num">{i + 1}</span><span className="step__icon"><Icon size={22} /></span><h3>{title}</h3><p>{text}</p></div>
      ))}
    </div>
  );
}

export default function HowItWorks() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">How It Works</span>
          <h1>From surplus to plate, with checks along the way.</h1>
        </div>
      </section>
      <section className="section"><div className="container"><h2>For donors</h2><Steps items={DONOR_STEPS} /></div></section>
      <section className="section section--tint"><div className="container"><h2>For NGOs</h2><Steps items={NGO_STEPS} /></div></section>
      <section className="section">
        <div className="container">
          <span className="eyebrow">Food quality verification</span>
          <h2>Three stages for every donation</h2>
          <div className="stack mt">
            {STAGES.map(([title, text]) => <div key={title} className="card"><h3>{title}</h3><p className="muted">{text}</p></div>)}
          </div>
          <p className="notice-box"><ClipboardCheck size={18} /> Screening supports food-safety decisions but does not certify food as safe. Food with unsafe handling, poor packaging or missing information is not accepted. FoodBridge follows the spirit of FSSAI surplus-food guidance, and partners remain responsible for complying with applicable regulations. For licence details, see the official <a href="https://foscos.fssai.gov.in/" target="_blank" rel="noreferrer">FSSAI FoSCoS portal</a>.</p>
          <div className="hero__cta"><Link to="/signin?tab=register" className="btn btn--primary btn--lg">Get started</Link></div>
        </div>
      </section>
    </>
  );
}
