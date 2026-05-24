import { prisma } from "./prisma";

// Haversine: distance between two GPS coords in km
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth radius in km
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

export async function calculateDeliveryFee(customerLat: number | null, customerLng: number | null) {
  const config = await getShopConfig();
  if (customerLat === null || customerLng === null) {
    return { fee: config.minFee, distance: 0, config };
  }
  const distance = haversineKm(config.shopLat, config.shopLng, customerLat, customerLng);
  if (config.freeAboveKm && distance > config.freeAboveKm) {
    // Optional: if distance very far, refuse or apply max
  }
  const raw = config.baseFee + distance * config.perKmRate;
  const fee = Math.max(raw, config.minFee);
  return { fee: Math.round(fee), distance: Math.round(distance * 10) / 10, config };
}