export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl p-3">
      <div className="skeleton mb-3 h-12 rounded-xl" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-56 rounded-2xl" />)}
      </div>
    </div>
  );
}
