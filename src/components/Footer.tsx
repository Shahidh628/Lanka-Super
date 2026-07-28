import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-12">
      <div className="bg-emerald-700">
        <div className="px-6 md:px-10 lg:px-14 py-4 text-center">
          <p className="text-white flex flex-wrap items-center justify-center gap-3">
            <span className="font-bold">Get New Arrivals and Exclusive Offers</span>
            <a href="https://wa.me/94755757747" target="_blank" rel="noopener" className="inline-block bg-white text-emerald-700 px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-emerald-50">
              Contact us on WhatsApp
            </a>
          </p>
        </div>
      </div>

      <div className="bg-emerald-800 text-center py-3 text-white text-sm">
        To order by phone, call <strong className="text-yellow-300 text-base">+94 75 575 7747</strong>
      </div>

      <div className="px-6 md:px-10 lg:px-14 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div>
            <Logo variant="compact" size={48} />
            <p className="text-sm mt-4 leading-relaxed">
              Sri Lanka&apos;s smart grocery delivery service. Fresh produce, AI-powered budget suggestions, and live order tracking &mdash; delivered to your door.
            </p>
            <div className="mt-4 flex gap-3">
              <SocialIcon href="https://www.facebook.com/profile.php?id=61581730920288" label="Facebook" path="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
              <SocialIcon href="https://www.instagram.com/lanka_super.lk" label="Instagram" path="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41 1.27-.06 1.65-.07 4.85-.07M12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63a5.9 5.9 0 0 0-2.13 1.38A5.9 5.9 0 0 0 .63 4.14c-.3.76-.5 1.64-.56 2.91C.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.31.8.72 1.48 1.38 2.13.66.66 1.33 1.07 2.13 1.38.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56.8-.31 1.48-.72 2.13-1.38.66-.66 1.07-1.33 1.38-2.13.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91a5.9 5.9 0 0 0-1.38-2.13A5.9 5.9 0 0 0 19.86.63c-.76-.3-1.64-.5-2.91-.56C15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zm0 10.16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z" />
              <SocialIcon href="https://wa.me/94755757747" label="WhatsApp" path="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 0 1 8.413 3.488 11.824 11.824 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24z" />
            </div>
          </div>

          <div>
            <h3 className="text-white font-bold mb-4">Shop</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/shop" className="hover:text-yellow-300">All Products</Link></li>
              <li><Link href="/shop?category=vegetables" className="hover:text-yellow-300">Vegetables</Link></li>
              <li><Link href="/shop?category=fruits" className="hover:text-yellow-300">Fruits</Link></li>
              <li><Link href="/shop?category=dairy" className="hover:text-yellow-300">Dairy &amp; Eggs</Link></li>
              <li><Link href="/shop?category=grains" className="hover:text-yellow-300">Grains &amp; Rice</Link></li>
              <li><Link href="/shop?category=meat-seafood" className="hover:text-yellow-300">Meat &amp; Seafood</Link></li>
              <li><Link href="/shop?category=household-cleaning" className="hover:text-yellow-300">Household &amp; Cleaning</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold mb-4">Customer Service</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-yellow-300">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-yellow-300">Contact Us</Link></li>
              <li><Link href="/faq" className="hover:text-yellow-300">FAQs</Link></li>
              <li><Link href="/customer/orders" className="hover:text-yellow-300">Track Your Order</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold mb-4">Get in Touch</h3>
            <ul className="space-y-2 text-sm">
              <li>No 49, Kotmale Road, Nawalapitiya</li>
              <li><a href="tel:+94755757747" className="hover:text-yellow-300">+94 75 575 7747</a></li>
              <li><a href="mailto:lankasupernp@gmail.com" className="hover:text-yellow-300">lankasupernp@gmail.com</a></li>
              <li>8:00 AM &mdash; 10:00 PM daily</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-6 text-center text-sm">
          <p className="text-gray-400">&copy; 2026 Lanka Super. Online Shopping for Sri Lankans across the country.</p>
        </div>
      </div>
    </footer>
  );
}

function SocialIcon({ href, label, path }: { href: string; label: string; path: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" aria-label={label}
      className="w-9 h-9 bg-gray-800 hover:bg-emerald-700 rounded-full flex items-center justify-center transition">
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d={path}/></svg>
    </a>
  );
}