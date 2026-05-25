import Link from "next/link";
import Logo from "./Logo";

export default function AuthHeader() {
  return (
    <header className="bg-emerald-700 text-white py-3 shadow">
      <div className="max-w-6xl mx-auto px-6 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2">
          <Logo variant="compact" size={36} onDark />
        </Link>
        <nav className="flex gap-4 text-sm items-center">
          <Link href="/" className="hover:text-yellow-300">Home</Link>
          <Link href="/shop" className="hover:text-yellow-300">Shop</Link>
          <Link href="/about" className="hover:text-yellow-300">About</Link>
          <Link href="/contact" className="hover:text-yellow-300">Contact</Link>
          <Link href="/faq" className="hover:text-yellow-300">FAQ</Link>
        </nav>
      </div>
    </header>
  );
}