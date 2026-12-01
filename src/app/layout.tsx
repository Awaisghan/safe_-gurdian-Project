import type { Metadata } from "next";
import "./globals.css";
import "./hero.css";
import "./how-it-works.css";
import "./key-features.css";
import "./safety-cta.css";
import "./safety-scenarios.css";
import "./scroll-reveal.css";
import "./footer.css";
import "./auth.css";
import "./dashboard.css";
import "./dashboard-views.css";

export const metadata: Metadata = {
  title: "Safe Guardian | Your Personal Safety Companion",
  description: "Your personal safety companion. Discreet SOS alerts, trusted emergency contacts, and location sharing with permission.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
