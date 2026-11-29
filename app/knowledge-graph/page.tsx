import { Navbar } from "@/components/shared/navbar";
import { KnowledgeGraphClient } from "@/components/knowledge-graph/knowledge-graph-client";
import { createClient } from "@/lib/supabase/server";

export default async function KnowledgeGraphPage() {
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
      <KnowledgeGraphClient />
    </div>
  );
}
