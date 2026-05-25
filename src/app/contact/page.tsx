import Link from "next/link";
import Logo from "@/components/Logo";
import ContactForm from "@/components/ContactForm";

export const metadata = { title: "Contact Us - Lanka Super" };

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="bg-emerald-700 text-white py-4">
        <div className="max-w-6xl mx-auto px-6 flex justify-between items-center">
          <Link href="/"><Logo variant="compact" size={40} onDark /></Link>
          <nav className="flex gap-6 text-sm">
            <Link href="/" className="hover:text-yellow-300">Home</Link>
            <Link href="/shop" className="hover:text-yellow-300">Shop</Link>
            <Link href="/about" className="hover:text-yellow-300">About</Link>
            <Link href="/contact" className="font-bold border-b-2 border-yellow-300">Contact</Link>
            <Link href="/faq" className="hover:text-yellow-300">FAQ</Link>
            <Link href="/login" className="bg-yellow-400 text-emerald-900 px-4 py-1.5 rounded-lg font-medium">Sign in</Link>
          </nav>
        </div>
      </header>

      <section className="bg-gradient-to-br from-emerald-50 to-green-100 py-12">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Contact Us</h1>
          <p className="text-lg text-gray-700">We&apos;d love to hear from you. Reach out anytime!</p>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h2 className="text-2xl font-bold text-emerald-700 mb-6">Get in Touch</h2>

            <div className="space-y-4 mb-8">
              <InfoCard icon="&#128205;" label="Address">
                No 49, Kotmale Road,<br />
                Nawalapitiya, Sri Lanka
              </InfoCard>

              <InfoCard icon="&#128222;" label="Phone">
                <a href="tel:+94755757747" className="text-emerald-700 hover:underline">+94 75 575 7747</a>
              </InfoCard>

              <InfoCard icon="&#9993;" label="Email">
                <a href="mailto:lankasupernp@gmail.com" className="text-emerald-700 hover:underline break-all">
                  lankasupernp@gmail.com
                </a>
              </InfoCard>

              <InfoCard icon="&#128340;" label="Opening Hours">
                Every day<br />
                8:00 AM - 10:00 PM
              </InfoCard>
            </div>

            <h3 className="font-bold mb-3 text-gray-900">Follow Us</h3>
            <div className="flex gap-3">
              <SocialLink
                href="https://www.facebook.com/profile.php?id=61581730920288"
                label="Facebook"
                color="bg-blue-600 hover:bg-blue-700"
                path="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"
              />
              <SocialLink
                href="https://www.instagram.com/lanka_super.lk"
                label="Instagram"
                color="bg-pink-600 hover:bg-pink-700"
                path="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41 1.27-.06 1.65-.07 4.85-.07"
              />
              <SocialLink
                href="https://wa.me/94755757747"
                label="WhatsApp"
                color="bg-green-600 hover:bg-green-700"
                path="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 0 1 8.413 3.488 11.824 11.824 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24z"
              />
            </div>

            <div className="mt-8">
              <h3 className="font-bold mb-3 text-gray-900">Find Us</h3>
              <div className="rounded-xl overflow-hidden border h-64">
                <iframe
                  src="https://www.openstreetmap.org/export/embed.html?bbox=80.5234%2C7.04%2C80.5434%2C7.06&layer=mapnik&marker=7.0497%2C80.5334"
                  width="100%" height="100%" style={{ border: 0 }}
                  loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                  title="Lanka Super location" />
              </div>
              <a href="https://www.openstreetmap.org/?mlat=7.0497&mlon=80.5334#map=15/7.0497/80.5334"
                target="_blank" rel="noopener" className="text-xs text-emerald-700 hover:underline mt-2 inline-block">
                Open in maps &#8599;
              </a>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-emerald-700 mb-6">Send us a Message</h2>
            <ContactForm />
          </div>
        </div>
      </main>
    </div>
  );
}

function InfoCard({ icon, label, children }: { icon: string; label: string; children: React.ReactNode }) {
  return (
    <div className="bg-emerald-50 p-4 rounded-xl flex gap-4 items-start">
      <span className="text-2xl" dangerouslySetInnerHTML={{ __html: icon }} />
      <div>
        <p className="text-xs uppercase tracking-wide text-emerald-700 font-bold mb-1">{label}</p>
        <div className="text-gray-800">{children}</div>
      </div>
    </div>
  );
}

function SocialLink({ href, label, color, path }: { href: string; label: string; color: string; path: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" aria-label={label}
      className={`w-11 h-11 ${color} text-white rounded-full flex items-center justify-center transition`}>
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d={path}/></svg>
    </a>
  );
}