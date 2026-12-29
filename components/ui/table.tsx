/** A table that scrolls sideways inside its card on narrow screens. */
export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
      <table className="w-full text-sm [&_td]:border-t [&_td]:px-4 [&_td]:py-2.5 [&_td+td]:tabular-nums">
        <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
          <tr>{head.map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
