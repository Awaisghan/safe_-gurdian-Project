import Image from "next/image";
import { Check, Layers, ShieldCheck, Target, UserRound } from "lucide-react";

const features = ["One-Tap SOS Alert", "Manage Trusted Contacts", "Real-time Location Sharing", "Alert History & Status Tracking", "AI-Based Emergency Assistance", "Privacy & User Control"];
const reasons = [
  { icon: Target, title: "Fast Response", text: "Get help within seconds." },
  { icon: ShieldCheck, title: "Reliable & Secure", text: "Your data and location are protected." },
  { icon: Layers, title: "SRS Compliant", text: "Built as per software requirements (University Project)." },
  { icon: UserRound, title: "User Controlled", text: "You decide what to share and when." },
];

export default function KeyFeatures() {
  return <section className="kf-section" id="key-features" aria-labelledby="key-features-title">
    <div className="kf-inner">
      <div className="kf-copy">
        <span className="kf-eyebrow">Key Features</span>
        <h2 id="key-features-title">Everything You Need<br />for Safer Living</h2>
        <p className="kf-intro">A complete safety solution that combines instant alerts, smart assistance, and real-time communication.</p>
        <ul className="kf-checklist">{features.map(feature => <li key={feature}><span><Check /></span>{feature}</li>)}</ul>
      </div>
      <div className="kf-supplied-art">
        <Image src="/images/key-features-phones.png" alt="Safe Guardian phones showing live location, an active emergency alert and alert history" width={1536} height={1024} sizes="(max-width: 800px) 90vw, 44vw" />
      </div>
      <aside className="kf-reasons" aria-labelledby="why-choose-title">
        <h2 id="why-choose-title">Why Choose<br />Safe Guardian?</h2>
        <ul>{reasons.map(({ icon: Icon, title, text }) => <li key={title}><Icon strokeWidth={1.8} /><div><h3>{title}</h3><p>{text}</p></div></li>)}</ul>
      </aside>
    </div>
  </section>;
}
