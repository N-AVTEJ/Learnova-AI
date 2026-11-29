import { Navbar } from "@/components/shared/navbar";
import { AnalyticsClient } from "@/components/analytics/analytics-client";
import { getServerAuth } from "@/lib/auth-server";

export default async function AnalyticsPage() {
  const auth = await getServerAuth();
  const userEmail = auth?.email ?? null;

  return (
    <div className="min-h-screen bg-background bg-radial-spotlight">
      <Navbar userEmail={userEmail} />
      <AnalyticsClient />
    </div>
  );
}
