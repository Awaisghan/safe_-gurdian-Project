import { Suspense } from "react";
import DashboardShell from "@/components/dashboard-shell";
import { getSession } from "@/lib/session";

async function AuthenticatedDashboard() {
  const session = await getSession();

  return (
    <DashboardShell
      initialUser={
        session
          ? { fullName: session.fullName, email: session.email }
          : undefined
      }
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "#f4f6fb" }} />}>
      <AuthenticatedDashboard />
    </Suspense>
  );
}
