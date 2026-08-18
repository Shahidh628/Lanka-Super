import QRCode from "qrcode";
import { getBaseUrl } from "@/utils/baseUrl";

export function buildScanUrl(orderId: string): string {
  return `${getBaseUrl()}/scan/${orderId}`;
}

export async function generateOrderQrDataUrl(orderId: string): Promise<string> {
  return QRCode.toDataURL(buildScanUrl(orderId), {
    width: 300,
    margin: 2,
    color: { dark: "#064e3b", light: "#ffffff" },
  });
}
