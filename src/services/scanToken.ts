import crypto from "crypto";

// Proves that a "confirm" action for an order was triggered by an actual, recent camera
// scan of that order's QR code — not just by loading or refreshing /scan/[id] in a browser.
//
// Without this, once someone has visited /scan/{orderId} once (via a real scan), that URL
// alone lets them keep clicking "Confirm" to advance through every remaining status, forever,
// without ever touching the physical parcel again. The token is minted fresh at the moment
// QrScannerClient actually decodes a QR code, and expires quickly — so a plain page refresh
// (which reuses an old/missing token) can no longer confirm anything on its own.
const TOKEN_TTL_MS = 90 * 1000; // 90 seconds — generous for scan -> tap "Confirm", too short to reuse later

function secret(): string {
  return process.env.AUTH_SECRET || "";
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("hex");
}

// The order's status at the moment of minting is baked into the signature. This makes the
// token single-use in practice without needing any server-side "already used" storage: the
// instant a confirm actually succeeds, the order's status changes, so re-submitting the same
// token against the (now different) current status fails signature verification immediately -
// closing a rapid refresh-and-click-again loophole within the token's freshness window.
export function generateScanToken(orderId: string, status: string): string {
  const ts = Date.now().toString();
  const payload = `${orderId}:${status}:${ts}`;
  return `${ts}.${sign(payload)}`;
}

export function verifyScanToken(orderId: string, status: string, token: string | null | undefined): boolean {
  if (!token || !secret()) return false;
  const [ts, sig] = token.split(".");
  if (!ts || !sig) return false;

  const expected = sign(`${orderId}:${status}:${ts}`);
  const expectedBuf = Buffer.from(expected, "utf8");
  const sigBuf = Buffer.from(sig, "utf8");
  if (expectedBuf.length !== sigBuf.length || !crypto.timingSafeEqual(expectedBuf, sigBuf)) {
    return false;
  }

  const age = Date.now() - Number(ts);
  return age >= 0 && age <= TOKEN_TTL_MS;
}
