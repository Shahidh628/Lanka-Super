import { auth } from "@/auth";
import CustomerNav from "@/components/CustomerNav";
import { CartProvider } from "@/components/CartContext";

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <CartProvider>
      <div className="min-h-screen bg-gray-50">
        <CustomerNav userName={session?.user.name ?? ""} />
        {children}
      </div>
    </CartProvider>
  );
}