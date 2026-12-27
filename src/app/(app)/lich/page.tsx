import { guard } from "@/lib/page";
import { todayVN } from "@/lib/calendar";
import { CalendarView } from "@/components/calendar";

export default async function Page() {
  const { canWrite } = await guard("truyenthong");
  return <CalendarView today={todayVN()} canWrite={canWrite} />;
}
