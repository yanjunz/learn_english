import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "纸页阅读",
  description: "边读边记，把生词存到云端生词本。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
