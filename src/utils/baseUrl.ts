// Resolves the public base URL to use for anything that has to work across devices
// (QR codes scanned on a rider's phone, PayHere's return/notify URLs, etc.) —
// preferring an explicit override, then Vercel's own auto-provided deployment URL,
// then falling back to localhost for local dev.
export function getBaseUrl(): string {
  if (process.env.NEXTAUTH_URL) return process.env.NEXTAUTH_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
