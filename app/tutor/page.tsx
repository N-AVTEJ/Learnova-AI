import { Navbar } from "@/components/shared/navbar";
import { TutorClient } from "@/components/tutor/tutor-client";
import { createClient } from "@/lib/supabase/server";

export default async function TutorPage({
  searchParams,
}: {
  searchParams: { topic?: string };
}) {
  let userEmail: string | null = null;
  let availableTopics: string[] = [];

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

      const { data: concepts } = await supabase
        .from("concepts")
        .select("title")
        .order("order_index", { ascending: true })
        .limit(12);
      availableTopics = (concepts ?? []).map((c) => c.title);
    } catch {
      userEmail = null;
    }
  }

  return (
    <div className="min-h-screen bg-background bg-radial-spotlight">
      <Navbar userEmail={userEmail} />
      <TutorClient
        initialTopic={searchParams.topic || ""}
        availableTopics={availableTopics}
      />
    </div>
  );
}
