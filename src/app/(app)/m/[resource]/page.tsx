import { notFound } from "next/navigation";
import { getResource } from "@/modules";
import { guard } from "@/lib/page";
import { ListPage } from "@/components/resource";

export default async function Page({ params }: { params: Promise<{ resource: string }> }) {
  const r = getResource((await params).resource);
  if (!r) notFound();
  const { canWrite } = await guard(r.module);
  return <ListPage key={r.key} resourceKey={r.key} canWrite={canWrite} />;
}
