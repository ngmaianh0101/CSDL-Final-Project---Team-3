import { guard } from "@/lib/page";
import { Report } from "@/components/analytics";
export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await guard("truyenthong");
  return <Report id={Number((await searchParams).id) || 0} />;
}
