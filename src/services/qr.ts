import QRCode from "qrcode";

export function buildScanUrl(orderId: string): string {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  return `${baseUrl}/scan/${orderId}`;
}

export async function generateOrderQrDataUrl(orderId: string): Promise<string> {
  return QRCode.toDataURL(buildScanUrl(orderId), {
    width: 300,
    margin: 2,
    color: { dark: "#064e3b", light: "#ffffff" },
  });
}
