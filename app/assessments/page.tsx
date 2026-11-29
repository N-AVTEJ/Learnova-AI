import { Navbar } from "@/components/shared/navbar";
import { AssessmentsClient } from "@/components/assessments/assessments-client";
import { createClient } from "@/lib/supabase/server";

export default async function AssessmentsPage() {
  let userEmail: string | null = null;
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userEmail = user?.email ?? null;
    } catch {
      userEmail = null;
    }
  }

  return (
    <div className="min-h-screen bg-background bg-radial-spotlight">
      <Navbar userEmail={userEmail} />
      <AssessmentsClient />
    </div>
  );
}
