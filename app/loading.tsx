export default function Loading() {
  return (
    <div className="animate-pulse space-y-3" role="status" aria-label="Loading">
      <div className="h-8 w-48 rounded-lg bg-muted" />
      {[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-xl bg-muted" />)}
    </div>
  );
}
