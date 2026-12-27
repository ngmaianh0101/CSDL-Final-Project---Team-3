// Chuyển kết quả AI sang quy trình sản xuất: tạo CONTENT (nếu cần) + CONTENT_VERSION ở trạng thái Nháp.
import { z } from "zod";
import { handle, HttpError } from "@/lib/api";
import { transaction } from "@/lib/db";
import { saveIn } from "@/lib/save";

const Body = z.object({
  id: z.number().int(), text: z.string().trim().min(1, "Nội dung trống").max(40000),
  contentid: z.number().int().positive().nullish(), title: z.string().max(500).optional(),
  contenttypeid: z.number().int().positive().nullish(),
});
export const POST = handle(async (user, req) => {
  const b = Body.parse(await req.json());
  return transaction(async (c) => {
    const g = (await c.query("SELECT * FROM pr_ai_generation WHERE generation_id=$1 FOR UPDATE", [b.id])).rows[0];
    if (!g) throw new HttpError(404, "Không tìm thấy kết quả AI.");
    const contentid = b.contentid ?? Number(await saveIn(c, user, "noi-dung", null, {
      title: b.title || g.title, contenttypeid: b.contenttypeid ?? null, eventid: g.event_id, assignedto: user.employeeid,
    }));
    const versionid = Number(await saveIn(c, user, "phien-ban", null, { contentid, productionstatus: "Draft", contenttext: b.text }));
    await c.query("UPDATE pr_ai_generation SET version_id=$1, edited_output=$2, updated_at=now() WHERE generation_id=$3", [versionid, b.text, b.id]);
    return { contentid, versionid };
  });
});
