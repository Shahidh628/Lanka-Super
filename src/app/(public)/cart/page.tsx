import { redirect } from "next/navigation";
import { auth } from "@/auth";
import GuestCartClient from "@/components/GuestCartClient";

export default async function PublicCartPage() {
  const session = await auth();
  if (session) {
    const role = session.user.role;
    if (role === "CUSTOMER") redirect("/customer/cart");
    redirect(role === "ADMIN" ? "/admin" : "/delivery");
  }
  return <GuestCartClient />;
}
