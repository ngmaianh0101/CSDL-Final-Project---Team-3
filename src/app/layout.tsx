import "./globals.css";
export const metadata = { title: "FTU Smart Communication Hub", description: "Phòng Truyền thông và Quan hệ đối ngoại – Trường Đại học Ngoại thương" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="vi"><body>{children}</body></html>;
}
