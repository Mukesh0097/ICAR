import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ICAR T-3 / T-4 IT study", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const nav = [["/", "Performance"], ["/syllabus", "Syllabus"], ["/tests", "Tests"], ["/mistakes", "Wrong answers"], ["/backup", "Backup"]];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="border-b border-neutral-300 dark:border-neutral-700">
          <div className="mx-auto flex max-w-5xl gap-4 overflow-x-auto px-4 py-3 text-sm font-medium whitespace-nowrap">
            {nav.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
          </div>
        </nav>
        <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
