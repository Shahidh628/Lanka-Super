import Link from "next/link";
import BulkProductImportForm from "@/components/BulkProductImportForm";

export default function BulkImportPage() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <Link href="/admin/products" className="text-emerald-700 hover:underline mb-4 inline-block">&larr; Back to products</Link>
      <h2 className="text-3xl font-bold mb-6">Bulk Upload Products</h2>
      <BulkProductImportForm />
    </main>
  );
}
