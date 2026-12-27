// Vercel có thể đặt tiền tố cho biến kết nối (vd STORAGE_DATABASE_URL), nên nhận cả hai dạng.
// Ưu tiên kết nối trực tiếp (unpooled) vì ứng dụng đặt search_path khi mở kết nối.
export function databaseUrl(env = process.env) {
  for (const name of ["DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING", "DATABASE_URL", "POSTGRES_URL", "URL_UNPOOLED", "URL"]) {
    const prefixed = name.startsWith("URL") ? [`STORAGE_${name}`] : [name, `STORAGE_${name}`];
    for (const key of prefixed) if (/^postgres(ql)?:\/\//.test(env[key] ?? "")) return env[key];
  }
  return undefined;
}
