import type { Metadata, Viewport } from "next";
import { APP_NAME, PLAY_MONEY_NOTICE } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Privates Spielgeld-Casino",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#07060b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className="h-full antialiased">
      <body className="room-bg flex min-h-full flex-col">
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="px-4 py-4 text-center text-xs text-zinc-500">{PLAY_MONEY_NOTICE}</footer>
      </body>
    </html>
  );
}
