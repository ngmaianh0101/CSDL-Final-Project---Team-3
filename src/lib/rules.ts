// Quy tắc nghiệp vụ kiểm tra ở tầng ứng dụng (bổ sung cho ràng buộc và trigger của CSDL).
import type { PoolClient } from "pg";
import type { User } from "./auth";
import { HttpError } from "./api";
import type { Row } from "./db";
import { can } from "./permissions";

export type Ctx = { c: PoolClient; user: User; data: Row; old?: Row };

const one = async (c: PoolClient, sql: string, params: unknown[]) => (await c.query(sql, params)).rows[0] as Row | undefined;
const now = async (c: PoolClient) =>
  (await one(c, "SELECT to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS') AS t", []))!.t as string;

const dateOrder = (data: Row, a: string, b: string, message: string) => {
  if (data[a] && data[b] && String(data[b]).slice(0, 10) < String(data[a]).slice(0, 10)) throw new HttpError(400, message);
};

/** Khóa phiên bản để hai người không thao tác chồng lên nhau, đồng thời kiểm tra điều kiện duyệt/đăng. */
async function usableVersion(c: PoolClient, versionid: number) {
  const v = await one(c, "SELECT * FROM content_version WHERE versionid = $1 FOR UPDATE", [versionid]);
  if (!v) throw new HttpError(400, "Phiên bản không tồn tại.");
  if (!v.iscurrent) throw new HttpError(409, "Phiên bản này không còn là phiên bản hiện hành. Hãy xử lý phiên bản mới nhất.");
  if (v.productionstatus === "Cancelled") throw new HttpError(409, "Phiên bản đã hủy.");
  return v;
}
const latestApproval = async (c: PoolClient, versionid: number) =>
  (await one(c, "SELECT approvalstatus FROM approval WHERE versionid = $1 ORDER BY approvalid DESC LIMIT 1", [versionid]))?.approvalstatus as
    | string
    | undefined;

export const beforeSave: Record<string, (ctx: Ctx) => Promise<void>> = {
  "su-kien": async ({ data }) => dateOrder(data, "startdate", "enddate", "Ngày kết thúc phải sau ngày bắt đầu."),
  "ke-hoach": async ({ data }) => dateOrder(data, "startdate", "enddate", "Ngày kết thúc phải sau ngày bắt đầu."),
  "hoat-dong-cong-dong": async ({ data }) => dateOrder(data, "startdate", "enddate", "Ngày kết thúc phải sau ngày bắt đầu."),
  "tai-tro": async ({ data }) => dateOrder(data, "receiveddate", "handoverdate", "Ngày bàn giao phải sau ngày tiếp nhận."),

  "noi-dung": async ({ user, data, old }) => {
    if (!old && !data.createdby) data.createdby = user.employeeid;
  },

  "phien-ban": async ({ c, data, old }) => {
    if (!old) {
      // khóa nội dung cha để số phiên bản không bị cấp trùng
      await c.query("SELECT 1 FROM content WHERE contentid = $1 FOR UPDATE", [data.contentid]);
      const r = await one(c, "SELECT COALESCE(max(versionnumber), 0) + 1 AS n FROM content_version WHERE contentid = $1", [data.contentid]);
      data.versionnumber = r!.n;
      data.iscurrent = true;
      return;
    }
    const changed = (data.contenttext ?? "") !== (old.contenttext ?? "").trim() || (data.fileurl ?? "") !== (old.fileurl ?? "");
    if (changed) {
      const locked = await one(
        c,
        `SELECT 1 AS x FROM approval WHERE versionid = $1 AND approvalstatus IN ('Approved','Pending')
         UNION ALL SELECT 1 FROM publication WHERE versionid = $1 LIMIT 1`,
        [old.versionid],
      );
      if (locked) throw new HttpError(409, "Phiên bản đã trình duyệt, được duyệt hoặc đã lên lịch đăng nên không sửa nội dung trực tiếp. Hãy tạo phiên bản mới.");
    }
  },

  "phe-duyet": async ({ c, user, data }) => {
    await usableVersion(c, data.versionid);
    const latest = await latestApproval(c, data.versionid);
    if (data.approvalstatus === "Pending") {
      if (latest === "Pending") throw new HttpError(409, "Phiên bản này đang chờ phê duyệt.");
      if (latest === "Approved") throw new HttpError(409, "Phiên bản này đã được duyệt.");
      return;
    }
    if (!can(user.roles, "truyenthong", "approve")) throw new HttpError(403, "Chỉ Admin hoặc Manager được phê duyệt.");
    if (data.approvalstatus === "Revoked" && latest !== "Approved") throw new HttpError(409, "Chỉ thu hồi được phiên bản đang ở trạng thái Đã duyệt.");
    data.approverid = user.employeeid;
    data.approvaldate = await now(c);
  },

  "dang-tai": async ({ c, data, old }) => {
    const versionid = data.versionid ?? old!.versionid;
    if (old?.publicationstatus === "Published" && data.publicationstatus !== "Published")
      throw new HttpError(409, "Lượt đăng đã thành công được giữ làm lịch sử, không đổi ngược trạng thái.");
    if (data.publicationstatus !== "Not Scheduled" && old?.publicationstatus !== "Published") {
      await usableVersion(c, versionid);
      if ((await latestApproval(c, versionid)) !== "Approved")
        throw new HttpError(409, "Phiên bản chưa được duyệt nên chưa thể lên lịch hoặc đăng.");
    }
    if (data.publicationstatus === "Scheduled" && !data.scheduleddate) throw new HttpError(400, "Đã lên lịch thì phải có Lịch đăng.");
    if (data.publicationstatus === "Published" && !data.publisheddate) data.publisheddate = await now(c);
    if (data.publicationstatus !== "Published" && data.publisheddate) throw new HttpError(400, "Chỉ lượt đăng thành công mới có Thời điểm đăng.");
  },

  "yeu-cau-bao-chi": async ({ data }) => {
    if (data.responsedate && !data.responsedecision) throw new HttpError(400, "Có ngày phản hồi thì phải ghi Phương án phản hồi.");
    dateOrder(data, "receiveddate", "responsedate", "Ngày phản hồi phải sau ngày nhận.");
  },

  "yeu-cau-noi-bo": async ({ c, data }) => {
    if (data.status === "Closed" && !data.completeddate) data.completeddate = await now(c);
    if (data.status !== "Closed") data.completeddate = null;
  },
};

export const beforeDelete: Record<string, (ctx: { c: PoolClient; old: Row }) => Promise<void>> = {
  "dang-tai": async ({ old }) => {
    if (old.publicationstatus === "Published") throw new HttpError(409, "Không xóa lượt đăng đã thành công (lưu lịch sử).");
  },
};

export const afterDelete: Record<string, (ctx: { c: PoolClient; old: Row }) => Promise<void>> = {
  // Xóa phiên bản hiện hành thì phiên bản liền trước trở lại làm hiện hành.
  "phien-ban": async ({ c, old }) => {
    if (old.iscurrent)
      await c.query(
        `UPDATE content_version SET iscurrent = TRUE WHERE versionid =
           (SELECT versionid FROM content_version WHERE contentid = $1 ORDER BY versionnumber DESC LIMIT 1)`,
        [old.contentid],
      );
  },
};
