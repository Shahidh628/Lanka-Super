"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const REGION_ID = "qr-scan-region";

export default function QrScannerClient() {
  const router = useRouter();
  const [error, setError] = useState("");
  const scannedRef = useRef(false);

  useEffect(() => {
    let scanner: import("html5-qrcode").Html5QrcodeScanner | null = null;
    let cancelled = false;

    import("html5-qrcode").then(({ Html5QrcodeScanner }) => {
      if (cancelled) return;
      scanner = new Html5QrcodeScanner(
        REGION_ID,
        { fps: 10, qrbox: { width: 250, height: 250 } },
        false
      );

      scanner.render(
        (decodedText: string) => {
          if (scannedRef.current) return;
          scannedRef.current = true;
          scanner?.clear().catch(() => {});

          try {
            const url = new URL(decodedText, window.location.origin);
            if (url.origin === window.location.origin && url.pathname.startsWith("/scan/")) {
              router.push(url.pathname);
              return;
            }
          } catch {
            // not a URL - fall through
          }

          // Fallback: treat the raw scanned text as an order id.
          router.push(`/scan/${decodedText}`);
        },
        () => {
          // ignore per-frame decode errors (fires constantly while no QR is in view)
        }
      );
    }).catch(() => setError("Could not start the camera scanner. Check camera permissions and try again."));

    return () => {
      cancelled = true;
      scanner?.clear().catch(() => {});
    };
  }, [router]);

  return (
    <div className="space-y-3">
      <div id={REGION_ID} className="rounded-xl overflow-hidden border" />
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <p className="text-xs text-gray-500 text-center">Point the camera at the parcel&apos;s QR label.</p>
    </div>
  );
}
