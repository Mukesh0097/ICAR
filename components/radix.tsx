"use client";
/** Client boundary so server pages can use Radix primitives. */
import { Accordion as A, Tabs as T } from "radix-ui";

export const TabsRoot = (p: React.ComponentProps<typeof T.Root>) => <T.Root {...p} />;
export const TabsContent = (p: React.ComponentProps<typeof T.Content>) => <T.Content {...p} />;
export const AccordionRoot = (p: React.ComponentProps<typeof A.Root>) => <A.Root {...p} />;
export const AccordionItem = (p: React.ComponentProps<typeof A.Item>) => <A.Item {...p} />;
export const AccordionHeader = (p: React.ComponentProps<typeof A.Header>) => <A.Header {...p} />;
export const AccordionTrigger = (p: React.ComponentProps<typeof A.Trigger>) => <A.Trigger {...p} />;
export const AccordionContent = (p: React.ComponentProps<typeof A.Content>) => <A.Content {...p} />;

export function TabList({ tabs }: { tabs: { value: string; label: React.ReactNode }[] }) {
  return (
    <T.List className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
      {tabs.map((t) => (
        <T.Trigger key={t.value} value={t.value}
          className="flex-1 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-primary/40 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm">
          {t.label}
        </T.Trigger>
      ))}
    </T.List>
  );
}
