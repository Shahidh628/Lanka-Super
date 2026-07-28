import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { redirect } from "next/navigation";
import { getShopConfig } from "@/services/delivery";
import CartItemRow from "@/components/CartItemRow";
import { lineTotal } from "@/utils/unit";

export default async function CartPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });

  const cart = customer?.carts;
  const items = cart?.items ?? [];
  const subtotal = items.reduce((s, i) => s + lineTotal(i.product, i.quantity), 0);
  const shop = await getShopConfig();

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold mb-6">Your Cart</h1>

      {items.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border text-center">
          <p className="text-gray-500 mb-4">Your cart is empty</p>
          <Link href="/customer/products" className="inline-block px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-3">
            {items.map((item) => (
              <CartItemRow key={item.id} item={{
                id: item.id, quantity: item.quantity,
                product: {
                  id: item.product.id, name: item.product.name, price: item.product.price,
                  unit: item.product.unit, sellByWeight: item.product.sellByWeight, minQuantity: item.product.minQuantity,
                  imageUrl: item.product.imageUrl,
                },
              }} />
            ))}
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border h-fit">
            <h3 className="font-bold text-lg mb-4">Order Summary</h3>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span><span>Rs. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Delivery (from {shop.shopName})</span>
                <span>Min Rs. {shop.minFee.toFixed(0)}</span>
              </div>
              <p className="text-xs text-gray-400 italic">Final fee calculated at checkout based on your location</p>
              <div className="border-t pt-2 flex justify-between font-bold">
                <span>Subtotal</span><span>Rs. {subtotal.toFixed(2)}</span>
              </div>
            </div>
            <Link href="/customer/checkout" className="block w-full text-center bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-lg font-medium">
              Proceed to Checkout
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}