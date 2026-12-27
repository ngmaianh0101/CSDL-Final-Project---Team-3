"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Check, Pencil, Plus, Send, Trash2, Undo2, XCircle, Sparkles } from "lucide-react";
import Link from "next/link";
import { getResource } from "@/modules";
import { api, Badge, ErrorBox, fmtDateTime, Loading, Modal, PageTitle, toast, useApi } from "./ui";
import { ResourceForm, ResourceTable, Value } from "./resource";
import { RequestPlans } from "./hub-extras";

const HISTORY_FIELD: Record<string, string> = { approvalstatus: "Phê duyệt", productionstatus: "Sản xuất", publicationstatus: "Đăng tải", status: "Trạng thái", relationshipstatus: "Quan hệ" };

function History({ entity, id, version }: { entity: string; id: string; version: number }) {
  const { data } = useApi<any[]>(`/api/history?entity=${entity}&id=${id}&v=${version}`);
  if (!data?.length) return null;
  return (
    <div className="card p-4">
      <h2 className="mb-2 font-semibold">Lịch sử xử lý</h2>
      <ul className="space-y-1">
        {data.map((h) => (
          <li key={h.history_id} className="flex flex-wrap items-center gap-2">
            <span className="w-32 text-stone-500">{fmtDateTime(h.changed_at)}</span>
            <span>{h.fullname ?? "Hệ thống"}</span><span className="text-stone-500">· {HISTORY_FIELD[h.field] ?? h.field}:</span>
            <Badge value={h.old_value} /> → <Badge value={h.new_value} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DetailPage({ resourceKey, id, canWrite, canApprove }: { resourceKey: string; id: string; canWrite: boolean; canApprove: boolean }) {
  const r = getResource(resourceKey)!;
  const router = useRouter();
  const { data: row, error, reload } = useApi<any>(`/api/r/${r.key}/${id}`);
  const [editing, setEditing] = useState(false);
  const [newVersion, setNewVersion] = useState(false);
  const [version, setVersion] = useState(0);
  const refresh = () => { reload(); setVersion((v) => v + 1); };

  if (error) return <ErrorBox message={error} />;
  if (!row) return <Loading />;
  const title = row[r.fields[0].name + "__label"] ?? (r.fields[0].type === "textarea" ? String(row[r.fields[0].name] ?? "").slice(0, 80) : row[r.fields[0].name]);

  const del = async () => {
    if (!confirm(`Xóa ${r.singular} này? Thao tác không hoàn tác được.`)) return;
    try { await api(`/api/r/${r.key}/${id}`, "DELETE"); toast("Đã xóa."); router.push(`/m/${r.key}`); }
    catch (e: any) { toast(e.message, false); }
  };
  const approval = async (status: string, label: string) => {
    const comments = prompt(`${label}. Ý kiến (có thể để trống):`, "");
    if (comments === null) return;
    try { await api("/api/r/phe-duyet", "POST", { versionid: row.versionid, approvalstatus: status, comments }); toast(`Đã ghi nhận: ${label}.`); refresh(); }
    catch (e: any) { toast(e.message, false); }
  };

  return (
    <div className="space-y-4">
      <PageTitle title={String(title ?? r.singular)} sub={r.title}>
        <button className="btn" onClick={() => router.back()}><ArrowLeft className="size-4" /> Quay lại</button>
        {canWrite && !r.appendOnly && <>
          <button className="btn" onClick={() => setEditing(true)}><Pencil className="size-4" /> Sửa / đổi trạng thái</button>
          <button className="btn btn-danger" onClick={del}><Trash2 className="size-4" /> Xóa</button>
        </>}
        {r.key === "noi-dung" && canWrite && <button className="btn btn-primary" onClick={() => setNewVersion(true)}><Plus className="size-4" /> Phiên bản mới</button>}
        {r.key === "phien-ban" && row.iscurrent && canWrite && <>
          <Link className="btn" href={`/tro-ly-ai?tab=review&version=${row.versionid}`}><Sparkles className="size-4" /> AI rà soát</Link>
          <button className="btn" onClick={() => approval("Pending", "Gửi phê duyệt")}><Send className="size-4" /> Gửi duyệt</button>
        </>}
        {r.key === "phien-ban" && row.iscurrent && canApprove && <>
          <button className="btn btn-primary" onClick={() => approval("Approved", "Phê duyệt")}><Check className="size-4" /> Duyệt</button>
          <button className="btn" onClick={() => approval("Rejected", "Yêu cầu chỉnh sửa")}><XCircle className="size-4" /> Yêu cầu sửa</button>
          <button className="btn" onClick={() => approval("Revoked", "Thu hồi phê duyệt")}><Undo2 className="size-4" /> Thu hồi</button>
        </>}
      </PageTitle>
      <dl className="card grid grid-cols-1 gap-x-6 p-4 sm:grid-cols-2">
        {r.fields.map((f) => (
          <div key={f.name} className={`border-b border-stone-100 py-2 ${f.type === "textarea" ? "sm:col-span-2" : ""}`}>
            <dt className="text-xs font-medium text-stone-500">{f.label}</dt>
            <dd className="mt-0.5"><Value f={f} row={row} full /></dd>
          </div>
        ))}
      </dl>
      {r.key === "yeu-cau-noi-bo" && <RequestPlans requestId={row.requestid} canWrite={canWrite} />}
      {r.children?.map((c) => {
        const child = getResource(c.resource)!;
        return <ResourceTable key={`${c.resource}-${version}`} r={child} canWrite={canWrite} fixed={{ [c.fk]: row[r.pk[0]] }} embedded />;
      })}
      <History entity={r.key} id={id} version={version} />
      {editing && (
        <Modal title={`Sửa ${r.singular}`} onClose={() => setEditing(false)}>
          <ResourceForm r={r} row={{ ...row, _id: id }} onCancel={() => setEditing(false)} onDone={() => { setEditing(false); refresh(); }} />
        </Modal>
      )}
      {newVersion && (
        <Modal title="Tạo phiên bản mới" onClose={() => setNewVersion(false)}>
          <ResourceForm r={getResource("phien-ban")!} preset={{ contentid: row.contentid, productionstatus: "Draft" }} onCancel={() => setNewVersion(false)} onDone={() => { setNewVersion(false); refresh(); }} />
        </Modal>
      )}
    </div>
  );
}
