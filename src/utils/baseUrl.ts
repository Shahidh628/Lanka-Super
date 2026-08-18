// Resolves the public base URL to use for anything that has to work across devices
// (QR codes scanned on a rider's phone, PayHere's return/notify URLs, etc.).
//
// VERCEL_URL is deployment-specific — it changes on every single deploy (e.g.
// "lanka-super-bgpxow8ly-xyz.vercel.app") and is NOT the stable domain users actually
// browse to. Using it caused QR codes to encode a different origin than the site the
// customer/rider was actually on, which the scanner's origin check then correctly
// rejected. VERCEL_PROJECT_PRODUCTION_URL is Vercel's stable production domain and is
// what we actually want; VERCEL_URL is only a reasonable fallback for preview deploys.
export function getBaseUrl(): string {
  if (process.env.NEXTAUTH_URL) return process.env.NEXTAUTH_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
