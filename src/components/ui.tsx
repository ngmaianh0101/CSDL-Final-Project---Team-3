"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Loader2, X } from "lucide-react";
import { ALL_STATUS_LABELS } from "@/modules/statuses";

export async function api<T = any>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !location.pathname.startsWith("/login")) location.href = "/login";
  if (!res.ok) throw new Error(data.error ?? "Có lỗi xảy ra.");
  return data as T;
}

export function useApi<T = any>(url: string | null) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    setLoading(true);
    api<T>(url)
      .then((d) => alive && (setData(d), setError("")))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [url, tick]);
  return { data, error, loading, reload: useCallback(() => setTick((t) => t + 1), []) };
}

export function toast(message: string, ok = true) {
  window.dispatchEvent(new CustomEvent("toast", { detail: { message, ok } }));
}
export function Toaster() {
  const [items, setItems] = useState<{ id: number; message: string; ok: boolean }[]>([]);
  useEffect(() => {
    const on = (e: any) => {
      const id = Date.now() + Math.random();
      setItems((x) => [...x, { id, ...e.detail }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), e.detail.ok ? 3000 : 7000);
    };
    window.addEventListener("toast", on);
    return () => window.removeEventListener("toast", on);
  }, []);
  return (
    <div className="fixed bottom-4 right-4 z-[60] space-y-2" role="status">
      {items.map((i) => (
        <div key={i.id} className={`max-w-sm rounded-lg px-4 py-3 text-white shadow-lg ${i.ok ? "bg-emerald-700" : "bg-red-700"}`}>{i.message}</div>
      ))}
    </div>
  );
}

export const Loading = () => <div className="flex items-center justify-center gap-2 p-8 text-stone-500"><Loader2 className="size-4 animate-spin" /> Đang tải…</div>;
export const Empty = ({ text = "Chưa có dữ liệu." }) => <div className="p-8 text-center text-stone-500">{text}</div>;
export const ErrorBox = ({ message }: { message: string }) => <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">{message}</div>;

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="card my-6 w-full max-w-2xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="btn" onClick={onClose} aria-label="Đóng"><X className="size-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const TONE: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-800", amber: "bg-amber-50 text-amber-800", red: "bg-red-50 text-red-800",
  blue: "bg-sky-50 text-sky-800", gray: "bg-stone-100 text-stone-700",
};
const COLOR: Record<string, string> = {
  Completed: "green", Approved: "green", Published: "green", Active: "green", Signed: "green", Accepted: "green", "Handed Over": "green", Received: "green", Closed: "green", "Đã phản hồi": "green",
  "In Progress": "blue", Scheduled: "blue", Processing: "blue", Reviewing: "blue", Committed: "blue", "Đang xử lý": "blue",
  Pending: "amber", "Pending Editing": "amber", "Pending Completion": "amber", Open: "amber", New: "amber", "Mới": "amber", High: "red",
  Rejected: "red", Revoked: "red", Failed: "red", Cancelled: "red", Terminated: "red", Expired: "red",
};
export const PRIORITY_LABEL: Record<string, string> = { High: "Cao", Medium: "Trung bình", Low: "Thấp" };
export const Badge = ({ value, label, tone }: { value?: string | null; label?: string; tone?: string }) =>
  value || label ? (
    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${TONE[tone ?? COLOR[value!] ?? "gray"]}`}>
      {label ?? ALL_STATUS_LABELS[value!] ?? PRIORITY_LABEL[value!] ?? value}
    </span>
  ) : <span className="text-stone-400">—</span>;

export const fmtDate = (v?: string | null) => (v ? v.slice(0, 10).split("-").reverse().join("/") : "—");
export const fmtDateTime = (v?: string | null) => (v ? `${fmtDate(v)} ${v.slice(11, 16)}` : "—");
export const fmtMoney = (v: unknown) => (v == null || v === "" ? "—" : `${Number(v).toLocaleString("vi-VN")} đ`);
export const fmtNum = (v: unknown) => (v == null ? "—" : Number(v).toLocaleString("vi-VN"));

export function PageTitle({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold text-brand-900">{title}</h1>
        {sub && <p className="mt-1 max-w-3xl text-stone-600">{sub}</p>}
      </div>
      <div className="no-print flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
