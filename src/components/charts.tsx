"use client";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ALL_STATUS_LABELS } from "@/modules/statuses";
import { Empty } from "./ui";

const COLORS = ["#9b1c31", "#57534e", "#d97706"];
const label = (v: string) => ALL_STATUS_LABELS[v] ?? (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split("-").reverse().slice(0, 2).join("/") : v);

export function Chart({ title, data, series = [["value", "Số lượng"]], line, note }: { title: string; data: any[]; series?: [string, string][]; line?: boolean; note?: string }) {
  const rows = data.filter((d) => series.some(([k]) => d[k] != null)).map((d) => ({ ...d, name: label(String(d.name)) }));
  const C: any = line ? LineChart : BarChart;
  return (
    <figure className="card p-4">
      <figcaption className="mb-2 font-semibold">{title}{note && <span className="ml-2 text-xs font-normal text-stone-500">{note}</span>}</figcaption>
      {!rows.length ? <Empty text="Chưa có dữ liệu để vẽ biểu đồ." /> : (
        <ResponsiveContainer width="100%" height={240}>
          <C data={rows} margin={{ left: -10, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} tickFormatter={(v: string) => (v.length > 16 ? v.slice(0, 15) + "…" : v)} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={55} />
            <Tooltip formatter={(v: any) => Number(v).toLocaleString("vi-VN")} />
            {series.length > 1 && <Legend />}
            {series.map(([k, n], i) => line
              ? <Line key={k} dataKey={k} name={n} stroke={COLORS[i]} strokeWidth={2} isAnimationActive={false} />
              : <Bar key={k} dataKey={k} name={n} fill={COLORS[i]} radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false} />)}
          </C>
        </ResponsiveContainer>
      )}
    </figure>
  );
}
