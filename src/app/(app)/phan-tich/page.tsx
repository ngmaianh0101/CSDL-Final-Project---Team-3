import { guard } from "@/lib/page";
import { Analytics } from "@/components/analytics";
export default async function Page() { const { canWrite } = await guard("truyenthong"); return <Analytics canWrite={canWrite} />; }
