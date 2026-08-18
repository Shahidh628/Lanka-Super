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

          // Pull the order id out of whatever was scanned (a full /scan/{id} URL, or just
          // a raw id) before minting a proof-of-scan token for it.
          let orderId = decodedText;
          try {
            const url = new URL(decodedText, window.location.origin);
            if (url.pathname.startsWith("/scan/")) {
              orderId = url.pathname.slice("/scan/".length);
            }
          } catch {
            // not a URL - decodedText is already the raw id
          }

          // Mint a short-lived token proving this navigation came from an actual camera
          // decode just now - required by /api/scan/[id] before it will confirm anything,
          // so simply refreshing/revisiting the resulting page later can't be used instead
          // of a real scan to keep advancing the order.
          fetch(`/api/scan/${orderId}/token`, { method: "POST" })
            .then((res) => (res.ok ? res.json() : Promise.reject()))
            .then((data: { token: string }) => {
              router.push(`/scan/${orderId}?st=${encodeURIComponent(data.token)}`);
            })
            .catch(() => {
              // Fall back to a token-less navigation - the confirm page will explain that a
              // fresh scan is needed if this account can't mint one (e.g. session expired).
              router.push(`/scan/${orderId}`);
            });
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
