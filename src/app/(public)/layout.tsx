import { prisma } from "@/services/prisma";
import PublicNav from "@/components/PublicNav";
import Footer from "@/components/Footer";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <PublicNav categories={categories} />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}