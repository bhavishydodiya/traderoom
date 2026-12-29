import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TradingView embed test — TradeRoom",
  robots: { index: false, follow: false },
};

export default function TradingViewTestLayout({ children }: { children: React.ReactNode }) {
  return children;
}
