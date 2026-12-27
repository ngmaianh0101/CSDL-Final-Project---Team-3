export function csvResponse(filename: string, headers: string[], rows: unknown[][]) {
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // chống chèn công thức khi mở bằng Excel
    return `"${s.replace(/"/g, '""')}"`;
  };
  const body = "\uFEFF" + [headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}.csv"`,
    },
  });
}
