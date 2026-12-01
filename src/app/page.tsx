"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import HowItWorks from "@/components/how-it-works";
import KeyFeatures from "@/components/key-features";
import SafetyScenarios from "@/components/safety-scenarios";
import ScrollReveal from "@/components/scroll-reveal";
import { Bell, Home as HomeIcon, Settings, Wifi, ArrowRight, BrainCircuit, CirclePlay, Mail, MapPin, Menu, Phone, ShieldCheck, Siren, Sparkles, UsersRound, X, Zap } from "lucide-react";

const features = [
  { icon: Zap, title: "Quick & Discreet", text: "Emergency Help" },
  { icon: UsersRound, title: "Trusted Contacts", text: "Get notified instantly" },
  { icon: MapPin, title: "Location Sharing", text: "Share your live location with permission" },
  { icon: BrainCircuit, title: "AI Assistance", text: "Smart, context-aware safety support" },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [panel, setPanel] = useState("demo");
  const dialog = useRef<HTMLDialogElement>(null);
  function openPanel(name: string) { setPanel(name); setMenuOpen(false); dialog.current?.showModal(); }

  return (
    <main id="home">
      <ScrollReveal />
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-art" role="img" aria-label="A woman in a red scarf looking confidently across a city at dusk" />
        <div className="phone-preview" aria-label="Safe Guardian mobile app preview">
          <div className="phone-notch" />
          <div className="phone-status"><span>9:41</span><Wifi size={14} /></div>
          <ShieldCheck className="phone-shield" size={34} />
          <strong className="phone-brand">Safe Guardian</strong>
          <p className="phone-tagline">Stay Safe,<br />Stay Connected</p>
          <button className="phone-sos" aria-label="Preview how SOS works" onClick={() => openPanel("demo")}><Wifi size={32} /><strong>SOS</strong></button>
          <span className="phone-caption">Emergency help, one tap away</span>
          <div className="phone-tabs" aria-hidden="true"><span><HomeIcon />Home</span><span><UsersRound />Contacts</span><span><Bell />Alerts</span><span><Settings />Settings</span></div>
        </div>
        <header className="header container">
          <a className="brand" href="#home" aria-label="Safe Guardian home">
            <span className="brand-mark"><ShieldCheck /><Siren className="brand-siren" /></span>
            <span><span className="brand-name">Safe <span>Guardian</span></span><span className="brand-tagline">AI-Based Emergency Alert System</span></span>
          </a>
          <nav className="desktop-nav" aria-label="Main navigation">
            <a href="#home" className="active" aria-current="page">Home</a>
            <a href="#key-features">Features</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How It Works</a>
            <button onClick={() => openPanel("about")}>About</button>
          </nav>
          <div className="header-actions"><Link className="button login" href="/login">Log In</Link><Link className="button primary small" href="/create-account">Get Started <ArrowRight size={17} /></Link></div>
          <button className="menu-toggle" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="mobile-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
          {menuOpen && <nav className="mobile-nav" id="mobile-nav" aria-label="Mobile navigation"><a href="#home" onClick={() => setMenuOpen(false)}>Home</a><a href="#key-features" onClick={() => setMenuOpen(false)}>Features</a><a href="#how-it-works" onClick={() => setMenuOpen(false)}>How It Works</a><button onClick={() => openPanel("about")}>About</button><Link href="/login">Log In</Link><Link href="/create-account">Get Started</Link></nav>}
        </header>
        <div className="hero-content container">
          <div className="hero-copy">
            <span className="eyebrow"><Sparkles size={16} /> AI-Powered Personal Safety</span>
            <h1 id="hero-title">Your Personal<br /><span>Safety</span> Companion</h1>
            <p className="hero-description">An intelligent emergency alert system that helps you<br className="desktop-break" /> get help instantly, notify your trusted contacts, and<br className="desktop-break" /> share your location when you’re in danger.</p>
            <div className="hero-actions"><Link className="button primary" href="/create-account">Get Started <ArrowRight size={20} /></Link><button className="button secondary" onClick={() => openPanel("demo")}><CirclePlay size={23} /> Watch Demo</button></div>
            <div className="trust-row"><span><ShieldCheck /><span>Instant SOS<br />Alert</span></span><span><UsersRound /><span>Notify<br />Trusted Contacts</span></span><span><MapPin /><span>Real-time<br />Location Sharing</span></span></div>
          </div>
        </div>
      </section>
      <section id="features" className="feature-strip container" aria-label="Safety features">
        {features.map(({ icon: Icon, title, text }) => <div className="feature" key={title}><span className="feature-icon"><Icon strokeWidth={1.8} /></span><div><h2>{title}</h2><p>{text}</p></div></div>)}
      </section>
      <HowItWorks />
      <KeyFeatures />
      <SafetyScenarios />
      <section className="safety-cta" id="get-started" aria-labelledby="safety-cta-title">
        <div className="safety-cta-content">
          <h2 id="safety-cta-title">Be Prepared. <span>Stay Safer.</span></h2>
          <p>Join Safe Guardian today and keep yourself and your loved ones connected<br className="desktop-break" /> and protected — anytime, anywhere.</p>
          <div className="safety-cta-actions">
            <Link className="button primary" href="/create-account">Get Started Now <ArrowRight size={18} /></Link>
            <button className="button secondary" onClick={() => openPanel("demo")}><CirclePlay size={21} /> Watch Demo</button>
          </div>
        </div>
      </section>
      <footer className="site-footer">
        <div className="site-footer-main container">
          <div className="footer-intro">
            <a className="brand footer-brand" href="#home" aria-label="Safe Guardian home">
              <span className="brand-mark"><ShieldCheck /><Siren className="brand-siren" /></span>
              <span><span className="brand-name">Safe <span>Guardian</span></span><span className="brand-tagline">AI-Based Emergency Alert System</span></span>
            </a>
            <p>Personal safety support for the moments when you need trusted help quickly.</p>
          </div>
          <div className="footer-links"><h2>Explore</h2><a href="#home">Home</a><a href="#key-features">Key Features</a><a href="#how-it-works">How It Works</a><a href="#safety-scenarios">Safety Scenarios</a></div>
          <div className="footer-links"><h2>Safety</h2><Link href="/create-account">Get Started</Link><button onClick={() => openPanel("demo")}>Watch Demo</button><button onClick={() => openPanel("about")}>About Safe Guardian</button></div>
          <div className="footer-contact"><h2>Need support?</h2><p>Set up your trusted contacts before you need them.</p><a href="mailto:support@safeguardian.app"><Mail />support@safeguardian.app</a><a href="tel:+920000000000"><Phone />+92 000 000 0000</a></div>
        </div>
        <div className="site-footer-bottom container"><span>© 2026 Safe Guardian. All rights reserved.</span><span>Built for safer, connected living.</span></div>
      </footer>
      <dialog ref={dialog} className="info-dialog" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <button className="dialog-close" aria-label="Close dialog" onClick={() => dialog.current?.close()}><X /></button>
        <ShieldCheck className="dialog-icon" size={38} />
        <h2>{panel === "demo" ? "How Safe Guardian works" : panel === "about" ? "Your personal safety companion" : panel === "login" ? "Welcome back" : "Start with Safe Guardian"}</h2>
        {panel === "demo" ? <><p className="preview-label">Product walkthrough · Preview</p><ol><li><strong>Set up your circle.</strong> Add trusted emergency contacts to your account.</li><li><strong>Ask for help discreetly.</strong> Use SOS when you need to alert your contacts.</li><li><strong>Keep them informed.</strong> Share your location with permission and track your alert status.</li></ol><p className="dialog-note">This is a frontend preview. No emergency alert is sent.</p></> : panel === "about" ? <p>Safe Guardian is an emergency alert project designed to help you reach trusted contacts discreetly, share your location with permission, and keep a record of your alerts.</p> : <><p>Account {panel === "login" ? "sign-in" : "registration"} is coming in the next phase.</p><p className="dialog-note">We’re building the frontend first. Accounts and emergency notifications will be connected when the backend is ready.</p><button className="button primary" onClick={() => openPanel("demo")}>Explore how it works</button></>}
      </dialog>
    </main>
  );
}
