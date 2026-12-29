"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card">
      <p>Something went wrong. Check that the database is reachable, then retry.</p>
      <button className="btn mt-3" onClick={reset}>Retry</button>
    </div>
  );
}
