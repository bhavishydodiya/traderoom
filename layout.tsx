import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TradeRoom — Live Trading Communities",
  description: "Join trading educators, teams and live chart rooms."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="gu"><body>{children}</body></html>;
}
