import { guard } from "@/lib/page";
import { Users } from "@/components/users";
export default async function Page() { await guard("quantri"); return <Users />; }
