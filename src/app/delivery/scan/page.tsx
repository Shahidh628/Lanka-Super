import QrScannerClient from "@/components/QrScannerClient";

export default function DeliveryScanPage() {
  return (
    <main className="max-w-md mx-auto px-6 py-8">
      <h2 className="text-2xl font-bold mb-1 text-gray-900">Scan parcel</h2>
      <p className="text-gray-500 text-sm mb-6">
        Scan the QR label on an assigned parcel to move it to the next status automatically.
      </p>
      <QrScannerClient />
    </main>
  );
}
