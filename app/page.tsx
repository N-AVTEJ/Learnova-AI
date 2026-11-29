import { Navbar } from "@/components/shared/navbar";
import { ScrollProgress } from "@/components/shared/scroll-progress";
import { LandingClient } from "@/components/landing/landing-client";
import { getServerAuth } from "@/lib/auth-server";

export default async function LandingPage() {
  const auth = await getServerAuth();
  const userEmail: string | null = auth?.email ?? null;

  return (
    <div className="min-h-screen bg-background bg-radial-spotlight">
      <ScrollProgress />
      <Navbar userEmail={userEmail} />
      <LandingClient />
    </div>
  );
}
