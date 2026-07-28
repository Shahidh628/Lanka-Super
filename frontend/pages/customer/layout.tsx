import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import CustomerNav from "@/components/CustomerNav";
import { CartProvider } from "@/components/CartContext";
import Footer from "@/components/Footer";

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return (
    <CartProvider>
      <div className="min-h-screen flex flex-col bg-gray-50">
        <CustomerNav userName={session?.user.name ?? ""} categories={categories} />
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
    </CartProvider>
  );
}