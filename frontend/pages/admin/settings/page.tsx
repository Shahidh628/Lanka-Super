import { getShopConfig } from "@/services/delivery";
import ShopSettingsForm from "@/components/ShopSettingsForm";

export default async function AdminSettingsPage() {
  const config = await getShopConfig();
  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-2 text-gray-900">Shop Settings</h2>
      <p className="text-gray-600 mb-6">Configure your shop location, delivery pricing, and free delivery threshold</p>
      <ShopSettingsForm config={{
        shopName: config.shopName,
        shopAddress: config.shopAddress,
        shopLat: config.shopLat,
        shopLng: config.shopLng,
        baseFee: config.baseFee,
        perKmRate: config.perKmRate,
        minFee: config.minFee,
        freeDeliveryAbove: config.freeDeliveryAbove,
      }} />
    </main>
  );
}