import { Navbar } from "@/components/shared/navbar";
import { KnowledgeGraphClient } from "@/components/knowledge-graph/knowledge-graph-client";
import { getServerAuth } from "@/lib/auth-server";

export default async function KnowledgeGraphPage() {
  const auth = await getServerAuth();
  const userEmail = auth?.email ?? null;
  const userKey = auth?.userId ?? userEmail ?? "anon";

  return (
    <div className="min-h-screen bg-background bg-radial-spotlight">
      <Navbar userEmail={userEmail} />
      <KnowledgeGraphClient userKey={userKey} />
    </div>
  );
}
