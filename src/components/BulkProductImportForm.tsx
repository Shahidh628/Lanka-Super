"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

type RowError = { row: number; name: string; status: "error"; errors: string[] };
type ImportResult = { created: number; updated: number; errors: RowError[] };

export default function BulkProductImportForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setError("");
    setResult(null);
    setLoading(true);

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/admin/products/import", { method: "POST", body: formData });
    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Import failed");
      toast.error("Import failed");
      return;
    }

    const data: ImportResult = await res.json();
    setResult(data);
    if (data.created + data.updated > 0) {
      toast.success(`Created ${data.created}, updated ${data.updated}`);
      router.refresh();
    }
    if (data.errors.length > 0) {
      toast.error(`${data.errors.length} row(s) had errors`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold text-gray-900">Upload a spreadsheet</h3>
            <p className="text-sm text-gray-500">Add or update many products at once from an Excel file.</p>
          </div>
          <a
            href="/templates/product-import-template.xlsx"
            download
            className="px-4 py-2 border border-emerald-600 text-emerald-700 rounded-lg text-sm font-medium hover:bg-emerald-50"
          >
            Download template
          </a>
        </div>

        <form onSubmit={handleUpload} className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700 file:font-medium hover:file:bg-emerald-100"
          />
          <button
            type="submit"
            disabled={!file || loading}
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-medium text-sm"
          >
            {loading ? "Uploading..." : "Upload"}
          </button>
        </form>
        {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
      </div>

      {result && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border">
          <h3 className="font-bold text-gray-900 mb-3">Results</h3>
          <div className="flex gap-3 mb-4">
            <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-medium">{result.created} created</span>
            <span className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-sm font-medium">{result.updated} updated</span>
            {result.errors.length > 0 && (
              <span className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-sm font-medium">{result.errors.length} error(s)</span>
            )}
          </div>

          {result.errors.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="py-2 pr-4">Row</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2">Problem</th>
                  </tr>
                </thead>
                <tbody>
                  {result.errors.map((r) => (
                    <tr key={r.row} className="border-b last:border-0">
                      <td className="py-2 pr-4 text-gray-600">{r.row}</td>
                      <td className="py-2 pr-4 font-medium text-gray-900">{r.name || "(blank)"}</td>
                      <td className="py-2 text-red-600">{r.errors.join("; ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
