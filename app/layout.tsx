import "@fontsource-variable/fira-code";
import "@fontsource-variable/roboto";
import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { Shell } from "@/components/Nav";
import "./globals.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ICAR T-3 / T-4 IT study", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
        <Toaster position="top-center" theme="system" richColors />
      </body>
    </html>
  );
}
