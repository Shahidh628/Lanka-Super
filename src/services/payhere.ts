import crypto from "crypto";

const MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID || "";
const MERCHANT_SECRET = process.env.PAYHERE_MERCHANT_SECRET || "";

// Card payment only goes live once both sandbox values are set in .env — until then,
// checkout falls back to the built-in dummy card simulator instead of erroring out.
export const payhereConfigured = Boolean(MERCHANT_ID && MERCHANT_SECRET);

export function getPayhereMerchantId(): string {
  return MERCHANT_ID;
}

function md5(input: string): string {
  return crypto.createHash("md5").update(input).digest("hex");
}

// PayHere's required "start payment" hash — see
// https://support.payhere.lk/api-&-mobile-sdk/checkout-api
export function generatePayhereHash(orderId: string, amount: number, currency = "LKR"): string {
  const amountFormatted = amount.toFixed(2);
  const hashedSecret = md5(MERCHANT_SECRET).toUpperCase();
  return md5(MERCHANT_ID + orderId + amountFormatted + currency + hashedSecret).toUpperCase();
}

// Verifies the signature PayHere sends to notify_url (server-to-server) before trusting
// a payment as complete. Also confirms the merchant_id in the payload is actually ours.
export function verifyPayhereNotify(params: {
  merchantId: string;
  orderId: string;
  payhereAmount: string;
  payhereCurrency: string;
  statusCode: string;
  md5sig: string;
}): boolean {
  if (!payhereConfigured) return false;
  if (params.merchantId !== MERCHANT_ID) return false;
  const hashedSecret = md5(MERCHANT_SECRET).toUpperCase();
  const local = md5(
    MERCHANT_ID + params.orderId + params.payhereAmount + params.payhereCurrency + params.statusCode + hashedSecret
  ).toUpperCase();

  const localBuf = Buffer.from(local, "utf8");
  const providedBuf = Buffer.from(params.md5sig.toUpperCase(), "utf8");
  if (localBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(localBuf, providedBuf);
}
