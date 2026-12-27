// Chạy toàn bộ website bằng một lệnh: database, bảng, dữ liệu mẫu, build, mở trình duyệt.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const DB_PORT = 54329;
const URL_WEB = "http://localhost:3000";

if (!existsSync(".env")) {
  const env = readFileSync(".env.example", "utf8")
    .replace(/^DATABASE_URL=.*$/m, `DATABASE_URL=postgresql://postgres:postgres@localhost:${DB_PORT}/ftu_communication_db`)
    .replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${randomBytes(32).toString("hex")}`);
  writeFileSync(".env", env);
}

const busy = (port) => new Promise((done) => {
  const s = net.connect(port, "localhost");
  s.on("connect", () => { s.end(); done(true); });
  s.on("error", () => done(false));
});
const run = (args) => new Promise((done, fail) => {
  spawn(process.execPath, args, { stdio: "inherit" }).on("exit", (code) => (code ? fail(new Error(`Lỗi ở bước: ${args.join(" ")}`)) : done()));
});
const openBrowser = () => {
  const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", URL_WEB]]
    : [process.platform === "darwin" ? "open" : "xdg-open", [URL_WEB]];
  spawn(cmd, args, { stdio: "ignore" }).on("error", () => {});
};

if (await busy(3000)) {
  console.log(`Cổng 3000 đang được dùng (có thể website đã mở sẵn). Đang mở ${URL_WEB}`);
  openBrowser();
  process.exit(0);
}

// Chỉ tự bật PostgreSQL đi kèm khi .env trỏ vào cổng riêng của nó.
let db;
if (readFileSync(".env", "utf8").includes(`:${DB_PORT}/`) && !(await busy(DB_PORT))) {
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  db = new EmbeddedPostgres({
    databaseDir: ".data", user: "postgres", password: "postgres", port: DB_PORT, persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
  });
  console.log("\n[1/3] Đang bật database...");
  if (!existsSync(".data/PG_VERSION")) await db.initialise();
  await db.start();
}

try {
  console.log("\n[2/3] Đang chuẩn bị dữ liệu...");
  await run(["--env-file=.env", "scripts/db-setup.mjs"]);
  await run(["--env-file=.env", "scripts/db-seed.mjs"]);
  if (!existsSync(".next/BUILD_ID")) {
    console.log("\n[3/3] Đang dựng website (lần đầu mất vài phút)...");
    await run(["node_modules/next/dist/bin/next", "build"]);
  }
} catch (e) {
  console.error(e.message);
  if (db) await db.stop();
  process.exit(1);
}

const web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1"], { stdio: "inherit" });
const stop = async () => { web.kill(); if (db) await db.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
process.on("SIGHUP", stop);
web.on("exit", stop);

for (let i = 0; i < 60 && !(await busy(3000)); i++) await new Promise((r) => setTimeout(r, 1000));
console.log(`\n=== WEBSITE ĐÃ CHẠY: ${URL_WEB} ===\nTài khoản: admin   Mật khẩu: Ftu@2026\nGiữ cửa sổ này mở. Đóng cửa sổ là tắt website.\n`);
openBrowser();
