import pg from "pg";

// Giữ ngày/giờ dạng chuỗi để không bị lệch múi giờ khi hiển thị.
pg.types.setTypeParser(1082, (v) => v); // date
pg.types.setTypeParser(1114, (v) => v); // timestamp
pg.types.setTypeParser(20, (v) => Number(v)); // bigint

const schema = process.env.DB_SCHEMA || "pr";
if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error("DB_SCHEMA không hợp lệ");

const g = globalThis as unknown as { pool?: pg.Pool };
export const pool =
  g.pool ??
  new pg.Pool({
    // Neon/Vercel: dùng kết nối trực tiếp (unpooled) vì cần đặt search_path khi mở kết nối.
    connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
    options: `-c search_path=${schema} -c timezone=Asia/Ho_Chi_Minh`,
    max: process.env.VERCEL ? 3 : 10,
  });
g.pool = pool;

export type Row = Record<string, any>;
export async function query<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await pool.query(sql, params)).rows as T[];
}

export async function transaction<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const result = await fn(c);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
