export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10" aria-busy="true" aria-live="polite">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-soft" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="card p-5">
            <div className="h-3 w-24 animate-pulse rounded bg-soft" />
            <div className="mt-4 h-6 w-32 animate-pulse rounded bg-soft" />
            <div className="mt-3 h-3 w-20 animate-pulse rounded bg-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}
