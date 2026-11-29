import { Navbar } from "@/components/shared/navbar";
import { AssessmentsClient } from "@/components/assessments/assessments-client";
import { getServerAuth } from "@/lib/auth-server";

export default async function AssessmentsPage({
  searchParams,
}: {
  searchParams?: { course?: string };
}) {
  const auth = await getServerAuth();
  const userEmail = auth?.email ?? null;
  const initialCourse =
    typeof searchParams?.course === "string" ? searchParams.course : undefined;

  return (
    <div className="min-h-screen bg-background bg-radial-spotlight">
      <Navbar userEmail={userEmail} />
      <AssessmentsClient initialCourse={initialCourse} />
    </div>
  );
}
