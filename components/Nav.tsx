"use client";
import { BarChart3, BookOpen, CalendarDays, ClipboardList, DatabaseBackup, GraduationCap, Layers, LogOut, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Performance", short: "Stats", icon: BarChart3, match: ["/attempts"] },
  { href: "/syllabus", label: "Syllabus", short: "Syllabus", icon: BookOpen, match: ["/topics"] },
  { href: "/tests", label: "Tests", short: "Tests", icon: ClipboardList, match: [] },
  { href: "/revise", label: "Revision", short: "Revise", icon: Layers, match: [] },
  { href: "/plan", label: "Study plan", short: "Plan", icon: CalendarDays, match: [] },
  { href: "/search", label: "Search", short: "Search", icon: Search, match: [] },
  { href: "/mistakes", label: "Wrong answers", short: "Mistakes", icon: RotateCcw, match: [] },
  { href: "/backup", label: "Backup", short: "Backup", icon: DatabaseBackup, match: [] },
];

// A phone has room for five tabs; the rest are linked from the performance page.
const onPhone = ["/", "/syllabus", "/tests", "/revise", "/plan"];

/** A sidebar on wide screens and a tab bar on phones. */
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/login") return <main className="grid min-h-dvh place-items-center p-4">{children}</main>;
  const active = (i: (typeof items)[number]) =>
    (i.href === "/" ? path === "/" : path.startsWith(i.href)) || i.match.some((m) => path.startsWith(m));
  return (
    <div className="md:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r bg-card p-3 md:flex">
        <div className="mb-6 flex items-center gap-3 px-2 pt-2">
          <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground"><GraduationCap className="size-5" /></span>
          <span><span className="block text-sm font-semibold">ICAR T-3 / T-4</span><span className="block text-xs text-muted-foreground">Information Technology</span></span>
        </div>
        <nav aria-label="Main" className="space-y-1">
          {items.map((i) => (
            <Link key={i.href} href={i.href} aria-current={active(i) ? "page" : undefined}
              className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                active(i) && "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary")}>
              <i.icon className="size-4" />{i.label}
            </Link>
          ))}
        </nav>
        <form action="/api/logout" method="post" className="mt-auto">
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted"><LogOut className="size-4" />Sign out</button>
        </form>
      </aside>
      <main className="mx-auto max-w-4xl px-4 pt-6 pb-28 md:px-8 md:pt-10 md:pb-16">{children}</main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        {items.filter((i) => onPhone.includes(i.href)).map((i) => (
          <Link key={i.href} href={i.href} aria-current={active(i) ? "page" : undefined}
            className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground", active(i) && "text-primary")}>
            <i.icon className="size-5" />{i.short}
          </Link>
        ))}
      </nav>
    </div>
  );
}
