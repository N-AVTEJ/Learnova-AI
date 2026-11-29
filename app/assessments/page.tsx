import { Navbar } from "@/components/shared/navbar";
import { AssessmentsClient } from "@/components/assessments/assessments-client";
import { getServerAuth } from "@/lib/auth-server";

export default async function AssessmentsPage() {
  const auth = await getServerAuth();
  const userEmail = auth?.email ?? null;

  return (
    <div className="min-h-screen bg-background bg-radial-spotlight">
      <Navbar userEmail={userEmail} />
      <AssessmentsClient />
    </div>
  );
}
