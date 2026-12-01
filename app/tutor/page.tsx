import { redirect } from "next/navigation";
import { Navbar } from "@/components/shared/navbar";
import { TutorClient } from "@/components/tutor/tutor-client";
import { getServerApiBaseUrl, getServerAuth } from "@/lib/auth-server";

export default async function TutorPage({
  searchParams,
}: {
  searchParams: { topic?: string };
}) {
  const auth = await getServerAuth();
  const userEmail = auth?.email ?? null;
  let availableTopics: string[] = [];

  if (auth) {
    try {
      const res = await fetch(`${getServerApiBaseUrl()}/api/knowledge-graph`, {
        headers: {
          Authorization: `Bearer ${auth.token}`,
        },
        cache: "no-store",
      });
      if (res.status === 401) {
        redirect("/api/auth/logout");
      }
      if (res.ok) {
        const data = (await res.json()) as {
          nodes?: { title: string }[];
        };
        availableTopics = (data.nodes ?? []).slice(0, 12).map((n) => n.title);
      }
    } catch {
      availableTopics = [];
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
