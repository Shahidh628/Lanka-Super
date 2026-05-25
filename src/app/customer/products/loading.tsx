import { ProductGridSkeleton } from "@/components/Skeletons";

export default function ProductsLoading() {
  return (
    <main className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex flex-col md:flex-row gap-6">
        <aside className="md:w-60 shrink-0">
          <div className="bg-white rounded-xl border p-4">
            <div className="h-5 bg-gray-200 rounded w-2/3 mb-3 animate-pulse" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-8 bg-gray-100 rounded my-1 animate-pulse" />
            ))}
          </div>
        </aside>
        <div className="flex-1">
          <div className="bg-gradient-to-r from-emerald-50 to-green-100 rounded-xl p-6 mb-6 animate-pulse">
            <div className="h-7 bg-emerald-200 rounded w-1/3 mb-2" />
            <div className="h-4 bg-emerald-100 rounded w-2/3" />
          </div>
          <ProductGridSkeleton count={8} />
        </div>
      </div>
    </main>
  );
}