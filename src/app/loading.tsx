export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-10 animate-pulse">
      <div className="h-8 w-64 bg-blush-100 rounded-lg mb-8" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-2xl bg-white border border-blush-100 overflow-hidden">
            <div className="aspect-square bg-blush-50" />
            <div className="p-3 space-y-2">
              <div className="h-3 w-3/4 bg-blush-100 rounded" />
              <div className="h-4 w-1/2 bg-blush-100 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
