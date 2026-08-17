import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { redirect } from "next/navigation";
import { getShopConfig } from "@/services/delivery";
import CheckoutForm from "@/components/CheckoutForm";
import { lineTotal, formatQuantity } from "@/utils/unit";
import { payhereConfigured } from "@/services/payhere";

export default async function CheckoutPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });
  const cart = customer?.carts;
  const items = cart?.items ?? [];
  if (items.length === 0) redirect("/customer/cart");

  const subtotal = items.reduce((s, i) => s + lineTotal(i.product, i.quantity), 0);
  const shop = await getShopConfig();

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold mb-6">Checkout</h1>
      <CheckoutForm
        defaultName={session.user.name ?? ""}
        subtotal={subtotal}
        payhereEnabled={payhereConfigured}
        items={items.map(i => ({
          id: i.id,
          name: i.product.sellByWeight
            ? `${i.product.name} (${formatQuantity(i.product, i.quantity)})`
            : `${i.product.name} x ${i.quantity}`,
          qty: i.quantity,
          total: lineTotal(i.product, i.quantity),
        }))}
        shopName={shop.shopName}
      />
    </main>
  );
}