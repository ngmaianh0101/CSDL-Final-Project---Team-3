import { guard } from "@/lib/page";
import { Assistant } from "@/components/assistant";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; version?: string }> }) {
  const { canWrite } = await guard("truyenthong");
  const sp = await searchParams;
  return <Assistant canWrite={canWrite} initialTab={sp.tab ?? "ideas"} versionId={Number(sp.version) || undefined} />;
}
