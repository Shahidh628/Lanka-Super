import { prisma } from "./prisma";

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export async function getShopConfig() {
  let config = await prisma.shopConfig.findUnique({ where: { id: "default" } });
  if (!config) {
    config = await prisma.shopConfig.create({ data: { id: "default" } });
  }
  return config;
}

export async function calculateDeliveryFee(
  customerLat: number | null,
  customerLng: number | null,
  orderSubtotal: number = 0
) {
  const config = await getShopConfig();

  // Free delivery if order subtotal meets threshold
  if (config.freeDeliveryAbove > 0 && orderSubtotal >= config.freeDeliveryAbove) {
    return { fee: 0, distance: customerLat && customerLng ? Math.round(haversineKm(config.shopLat, config.shopLng, customerLat, customerLng) * 10) / 10 : 0, config, isFree: true };
  }

  if (customerLat === null || customerLng === null) {
    return { fee: config.minFee, distance: 0, config, isFree: false };
  }
  const distance = haversineKm(config.shopLat, config.shopLng, customerLat, customerLng);
  const raw = config.baseFee + distance * config.perKmRate;
  const fee = Math.max(raw, config.minFee);
  return { fee: Math.round(fee), distance: Math.round(distance * 10) / 10, config, isFree: false };
}
