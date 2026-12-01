import { Backpack, Bell, GraduationCap, Mountain } from "lucide-react";

const scenarios = [
  { icon: GraduationCap, title: "University & Campus Safety", position: "0%" },
  { icon: Backpack, title: "While Traveling Alone", position: "33.3333%" },
  { icon: Bell, title: "Late-Night Commute", position: "66.6667%" },
  { icon: Mountain, title: "Outdoor & Remote Locations", position: "100%" },
];

export default function SafetyScenarios() {
  return <section className="scenarios" id="safety-scenarios" aria-labelledby="scenarios-title">
    <header className="scenarios-heading">
      <span>Suitable For</span>
      <h2 id="scenarios-title">Real-Life Safety Scenarios</h2>
      <p>Designed for everyday situations where you may need quick help.</p>
    </header>
    <ul className="scenario-grid">
      {scenarios.map(({ icon: Icon, title, position }) => <li className="scenario-card" key={title}>
        <div className="scenario-photo" style={{ backgroundPosition: `${position} 43%` }} aria-hidden="true" />
        <div className="scenario-caption"><span className="scenario-icon"><Icon strokeWidth={1.8} /></span><h3>{title}</h3></div>
      </li>)}
    </ul>
  </section>;
}
