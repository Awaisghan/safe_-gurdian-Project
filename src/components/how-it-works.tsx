import { ArrowRight, Check, LockKeyhole, Mail, Plus, ShieldCheck, UserRound, Wifi } from "lucide-react";


const steps = [
  { title: "Create Your Account", description: "Sign up and set up your profile." },
  { title: "Add Trusted Contacts", description: "Save your family or friends as emergency contacts." },
  { title: "Trigger SOS", description: "Tap the SOS button when you feel unsafe or need help." },
  { title: "Get Notified", description: "Your trusted contacts receive an alert with your location instantly." },
];

function MiniBrand() {
  return <div className={"hiw-brand"}><ShieldCheck /><span>Safe Guardian</span></div>;
}

function PhoneScreen({ step }: { step: number }) {
  return (
    <div className={`${"hiw-phone"} ${`hiw-screen${step}`}`} aria-hidden="true">
      <div className={"hiw-speaker"} />
      {step === 1 && <><MiniBrand /><strong className={"hiw-screenTitle"}>Create Account</strong><div className={"hiw-panel"}><div className={"hiw-field"}><UserRound />Full Name</div><div className={"hiw-field"}><Mail />Email</div><div className={"hiw-field"}><LockKeyhole />Password</div><span className={"hiw-signup"}>Sign Up</span></div></>}
      {step === 2 && <><strong className={"hiw-screenTitle"}>Emergency Contacts</strong><div className={`${"hiw-panel"} ${"hiw-contacts"}`} >{["Mother", "Brother"].map(name => <div className={"hiw-contact"} key={name}><span className={"hiw-avatar"}><UserRound /></span><span><strong>{name}</strong><small>Trusted contact</small></span><Check className={"hiw-contactCheck"} /></div>)}<span className={"hiw-addContact"}><Plus />Add Contact</span></div></>}
      {step === 3 && <><MiniBrand /><div className={"hiw-sos"}><Wifi /><strong>SOS</strong></div><span className={"hiw-tap"}>Tap to send an alert</span></>}
      {step === 4 && <><span className={"hiw-success"}><Check /></span><strong className={"hiw-sent"}>Alert Sent</strong><div className={`${"hiw-panel"} ${"hiw-results"}`}>{["Contacts Notified", "Location Shared", "Alert Recorded"].map(text => <span key={text}><Check />{text}</span>)}<span className={"hiw-details"}>View Details</span></div></>}
      <div className={"hiw-homeBar"} />
    </div>
  );
}

export default function HowItWorks() {
  return (
    <section id="how-it-works" className={"hiw-section"} aria-labelledby="how-it-works-title">
      <div className={"hiw-inner"}>
        <header className={"hiw-heading"}>
          <span className={"hiw-eyebrow"}>How It Works</span>
          <h2 id="how-it-works-title">Get Help in 4 Simple Steps</h2>
          <p>A fast and straightforward process designed for real emergencies.</p>
        </header>
        <ol className={"hiw-steps"}>
          {steps.map((step, index) => <li className={"hiw-step"} key={step.title}>
            <div className={"hiw-illustration"}><PhoneScreen step={index + 1} /><span className={"hiw-number"} aria-hidden="true">{index + 1}</span></div>
            {index < steps.length - 1 && <ArrowRight className={"hiw-arrow"} aria-hidden="true" />}
            <h3>{step.title}</h3><p>{step.description}</p>
          </li>)}
        </ol>
        <p className={"hiw-previewNote"}>Illustrative app screens. Location sharing requires your permission.</p>
      </div>
    </section>
  );
}
