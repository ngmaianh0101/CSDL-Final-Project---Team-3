import { notFound } from "next/navigation";
import { getResource } from "@/modules";
import { guard } from "@/lib/page";
import { DetailPage } from "@/components/detail";

export default async function Page({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await params;
  const r = getResource(resource);
  if (!r) notFound();
  const { canWrite, canApprove } = await guard(r.module);
  return <DetailPage key={`${r.key}-${id}`} resourceKey={r.key} id={id} canWrite={canWrite} canApprove={canApprove} />;
}
