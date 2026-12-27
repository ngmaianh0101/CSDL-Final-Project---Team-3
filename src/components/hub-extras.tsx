"use client";
import Link from "next/link";
import { api, Badge, toast, useApi } from "./ui";

export function RequestPlans({ requestId, canWrite }: { requestId: number; canWrite: boolean }) {
  const { data, reload } = useApi<any[]>(`/api/request-plans?requestId=${requestId}`);
  const { data: plans } = useApi<any[]>("/api/r/ke-hoach/options");
  const change = async (planId: number, remove = false) => {
    try { await api("/api/request-plans", "POST", { requestId, planId, remove }); toast(remove ? "Đã gỡ liên kết." : "Đã gắn kế hoạch."); reload(); }
    catch (e: any) { toast(e.message, false); }
  };
  return (
    <div className="card p-4">
      <h2 className="mb-2 font-semibold">Kế hoạch truyền thông xử lý yêu cầu này</h2>
      {!data?.length && <p className="text-stone-500">Chưa gắn kế hoạch.</p>}
      {data?.map((p) => <div key={p.planid} className="flex items-center gap-2 py-1"><Link className="text-brand-700 hover:underline" href={`/m/ke-hoach/${p.planid}`}>{p.planname}</Link><Badge value={p.status} />{canWrite && <button className="btn !py-0.5" onClick={() => change(p.planid, true)}>Gỡ</button>}</div>)}
      {canWrite && <select className="input mt-2 !w-auto" aria-label="Gắn kế hoạch" value="" onChange={(e) => e.target.value && change(Number(e.target.value))}>
        <option value="">+ Gắn kế hoạch…</option>{plans?.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
      </select>}
    </div>
  );
}
