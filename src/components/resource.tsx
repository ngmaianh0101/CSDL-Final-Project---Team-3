"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Download, Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { getResource } from "@/modules";
import type { Field, Resource } from "@/modules/types";
import { buildSchema, editableFields } from "@/lib/schema";
import { api, Badge, Empty, ErrorBox, fmtDate, fmtDateTime, fmtMoney, Loading, Modal, PageTitle, toast, useApi } from "./ui";

export function Value({ f, row, full }: { f: Field; row: any; full?: boolean }) {
  const v = row[f.name];
  if (f.ref) return v ? <Link className="text-brand-700 hover:underline" href={`/m/${f.ref}/${v}`}>{row[`${f.name}__label`] ?? v}</Link> : <span className="text-stone-400">—</span>;
  if (v === null || v === undefined || v === "") return <span className="text-stone-400">—</span>;
  if (f.type === "select") return <Badge value={v} />;
  if (f.type === "bool") return <Badge label={v ? "Có" : "Không"} tone={v ? "green" : "gray"} />;
  if (f.type === "date") return <>{fmtDate(v)}</>;
  if (f.type === "datetime") return <>{fmtDateTime(v)}</>;
  if (f.type === "money") return <>{fmtMoney(v)}</>;
  if (f.type === "url" && /^https?:\/\//i.test(v)) return <a className="break-all text-brand-700 hover:underline" href={v} target="_blank" rel="noopener noreferrer">{full ? v : "Mở liên kết"}</a>;
  const s = String(v);
  return <span className="whitespace-pre-wrap">{!full && s.length > 90 ? s.slice(0, 90) + "…" : s}</span>;
}

function RefSelect({ f, parentValue, register, current }: { f: Field; parentValue?: string; register: any; current?: any }) {
  const url = `/api/r/${f.ref}/options${f.dependsOn && parentValue ? `?parent=${f.dependsOn}&value=${parentValue}` : ""}`;
  const { data } = useApi<{ value: number; label: string }[]>(url);
  if (!data) return <select className="input" disabled><option>Đang tải…</option></select>;
  // key bảo đảm giá trị đang chọn được áp lại sau khi danh sách tải xong
  return (
    <select key={url} id={f.name} className="input" defaultValue={current ?? ""} {...register(f.name)}>
      <option value="">— Chọn —</option>
      {data.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function ResourceForm({ r, row, preset, onDone, onCancel }: { r: Resource; row?: any; preset?: Record<string, any>; onDone: (id: string) => void; onCancel: () => void }) {
  const isNew = !row;
  const fields = editableFields(r, isNew);
  const defaults = Object.fromEntries(fields.map((f) => {
    let v = row?.[f.name] ?? preset?.[f.name] ?? "";
    if (f.type === "datetime" && v) v = String(v).replace(" ", "T").slice(0, 16);
    return [f.name, v === "" ? "" : String(v)];
  }));
  const schema = buildSchema(r, isNew);
  const { register, handleSubmit, watch, formState } = useForm<any>({ defaultValues: defaults, resolver: zodResolver(schema) as any, });
  const [error, setError] = useState("");
  const values = watch();

  const submit = handleSubmit(async (_parsed, e) => {
    e?.preventDefault();
    try {
      setError("");
      const body = Object.fromEntries(fields.map((f) => [f.name, values[f.name] ?? ""]));
      const res = await api(isNew ? `/api/r/${r.key}` : `/api/r/${r.key}/${row._id}`, isNew ? "POST" : "PUT", body);
      toast(isNew ? `Đã thêm ${r.singular}.` : "Đã lưu thay đổi.");
      onDone(res.id ?? row?._id);
    } catch (err: any) { setError(err.message); }
  });

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {fields.map((f) => (
        <div key={f.name} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
          <label htmlFor={f.name} className="mb-1 block font-medium">{f.label}{f.required && <span className="text-red-600"> *</span>}</label>
          {f.type === "textarea" ? <textarea id={f.name} rows={f.name === "contenttext" ? 10 : 3} className="input" {...register(f.name)} />
            : f.type === "ref" ? <RefSelect f={f} register={register} current={values[f.name]} parentValue={f.dependsOn ? values[f.dependsOn] : undefined} />
            : f.type === "select" ? (
              <select id={f.name} className="input" {...register(f.name)}>
                <option value="">— Chọn —</option>
                {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : <input id={f.name} className="input" type={f.type === "date" ? "date" : f.type === "datetime" ? "datetime-local" : f.type === "money" || f.type === "number" ? "number" : f.type === "email" ? "email" : "text"} {...register(f.name)} />}
          {f.hint && <p className="mt-1 text-xs text-stone-500">{f.hint}</p>}
          {formState.errors[f.name] && <p className="mt-1 text-xs text-red-700">{String(formState.errors[f.name]?.message)}</p>}
        </div>
      ))}
      {error && <div className="sm:col-span-2"><ErrorBox message={error} /></div>}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" className="btn" onClick={onCancel}>Hủy</button>
        <button className="btn btn-primary" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Đang lưu…" : "Lưu"}</button>
      </div>
    </form>
  );
}

function FilterSelect({ f, value, onChange }: { f: Field; value: string; onChange: (v: string) => void }) {
  const { data } = useApi<{ value: any; label: string }[]>(f.ref ? `/api/r/${f.ref}/options` : null);
  const opts = f.ref ? data ?? [] : f.type === "bool" ? [{ value: "true", label: "Có" }, { value: "false", label: "Không" }] : f.options!;
  return (
    <select aria-label={`Lọc theo ${f.label}`} className="input !w-auto max-w-56" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{f.label}: tất cả</option>
      {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function ResourceTable({ r, canWrite, fixed, embedded }: { r: Resource; canWrite: boolean; fixed?: Record<string, any>; embedded?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState(r.sort);
  const [editing, setEditing] = useState<any>(null);
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);

  const sp = new URLSearchParams({ page: String(page), sort: sort.col, dir: sort.dir });
  if (dq) sp.set("q", dq);
  for (const [k, v] of Object.entries({ ...filters, ...fixed })) if (v) sp.set(`f_${k}`, String(v));
  const { data, error, loading, reload } = useApi<{ rows: any[]; total: number; pageSize: number }>(`/api/r/${r.key}?${sp}`);

  const columns = r.fields.filter((f) => f.list && !(fixed && f.name in fixed));
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const writable = canWrite && !r.appendOnly;

  const del = async (row: any) => {
    if (!confirm(`Xóa ${r.singular} này? Thao tác không hoàn tác được.`)) return;
    try { await api(`/api/r/${r.key}/${row._id}`, "DELETE"); toast("Đã xóa."); reload(); }
    catch (e: any) { toast(e.message, false); }
  };

  return (
    <div className="card">
      <div className="no-print flex flex-wrap items-center gap-2 border-b border-stone-200 p-3">
        {embedded && <h2 className="mr-auto font-semibold">{r.title}</h2>}
        {!embedded && <>
          <div className="relative mr-auto min-w-56 flex-1 sm:max-w-xs">
            <Search className="absolute left-2.5 top-2.5 size-4 text-stone-400" />
            <input className="input !pl-8" placeholder="Tìm kiếm…" aria-label="Tìm kiếm" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {r.fields.filter((f) => f.filter).map((f) => (
            <FilterSelect key={f.name} f={f} value={filters[f.name] ?? ""} onChange={(v) => { setFilters((x) => ({ ...x, [f.name]: v })); setPage(1); }} />
          ))}
          <a className="btn" href={`/api/r/${r.key}?${sp}&format=csv`}><Download className="size-4" /> CSV</a>
        </>}
        {canWrite && <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus className="size-4" /> Thêm {r.singular}</button>}
      </div>
      {error ? <div className="p-3"><ErrorBox message={error} /></div>
        : loading && !data ? <Loading />
        : !data?.rows.length ? <Empty text={dq || Object.values(filters).some(Boolean) ? "Không có kết quả phù hợp bộ lọc." : `Chưa có ${r.singular} nào.`} />
        : (
          <div className={`overflow-x-auto ${loading ? "opacity-60" : ""}`}>
            <table className="w-full">
              <thead><tr>
                {columns.map((f) => (
                  <th key={f.name} className="th">
                    <button className="inline-flex items-center gap-1" onClick={() => setSort({ col: f.name, dir: sort.col === f.name && sort.dir === "asc" ? "desc" : "asc" })}>
                      {f.label}{sort.col === f.name && (sort.dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                    </button>
                  </th>
                ))}
                {r.key === "noi-dung" && <th className="th">Trạng thái hiện hành</th>}
                {r.key === "yeu-cau-bao-chi" && <th className="th">Trạng thái</th>}
                <th className="th text-right">Thao tác</th>
              </tr></thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row._id} className="hover:bg-brand-50/50">
                    {columns.map((f, i) => <td key={f.name} className={`td ${i === 0 ? "min-w-48 font-medium" : ""}`}><Value f={f} row={row} /></td>)}
                    {r.key === "noi-dung" && <td className="td"><Badge value={row.current_status} /></td>}
                    {r.key === "yeu-cau-bao-chi" && <td className="td"><Badge value={row.derived_status} /></td>}
                    <td className="td whitespace-nowrap text-right">
                      <button className="btn !p-1.5" title="Xem chi tiết" aria-label="Xem chi tiết" onClick={() => router.push(`/m/${r.key}/${row._id}`)}><Eye className="size-4" /></button>{" "}
                      {writable && <>
                        <button className="btn !p-1.5" title="Sửa" aria-label="Sửa" onClick={() => setEditing(row)}><Pencil className="size-4" /></button>{" "}
                        <button className="btn btn-danger !p-1.5" title="Xóa" aria-label="Xóa" onClick={() => del(row)}><Trash2 className="size-4" /></button>
                      </>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      {data && data.total > 0 && (
        <div className="no-print flex items-center justify-between border-t border-stone-200 p-3 text-stone-600">
          <span>{data.total} bản ghi · trang {page}/{pages}</span>
          <span className="flex gap-2">
            <button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button>
            <button className="btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>Sau</button>
          </span>
        </div>
      )}
      {editing && (
        <Modal title={editing === "new" ? `Thêm ${r.singular}` : `Sửa ${r.singular}`} onClose={() => setEditing(null)}>
          <ResourceForm r={r} row={editing === "new" ? undefined : editing} preset={fixed} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); reload(); }} />
        </Modal>
      )}
    </div>
  );
}

export function ListPage({ resourceKey, canWrite }: { resourceKey: string; canWrite: boolean }) {
  const r = getResource(resourceKey)!;
  return (
    <>
      <PageTitle title={r.title} sub={<>{r.nghiepVu && <span className="mr-2"><Badge label={`Nghiệp vụ ${r.nghiepVu.join(", ")}`} tone="gray" /></span>}{r.note}</>} />
      <ResourceTable r={r} canWrite={canWrite} />
    </>
  );
}
