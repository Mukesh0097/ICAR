export function PageHeader({ title, description, children }: { title: string; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </header>
  );
}

export const SectionTitle = ({ children }: { children: React.ReactNode }) =>
  <h2 className="mt-8 mb-3 text-lg font-semibold tracking-tight">{children}</h2>;

export const Empty = ({ children }: { children: React.ReactNode }) =>
  <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{children}</div>;
