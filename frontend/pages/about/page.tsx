import Link from "next/link";
import Logo from "@/components/Logo";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="bg-emerald-700 text-white py-4">
        <div className="max-w-6xl mx-auto px-6 flex justify-between items-center">
          <Link href="/"><Logo variant="compact" size={40} onDark /></Link>
          <nav className="flex gap-6 text-sm">
            <Link href="/" className="hover:text-yellow-300">Home</Link>
            <Link href="/shop" className="hover:text-yellow-300">Shop</Link>
            <Link href="/about" className="font-bold border-b-2 border-yellow-300">About</Link>
            <Link href="/contact" className="hover:text-yellow-300">Contact</Link>
            <Link href="/faq" className="hover:text-yellow-300">FAQ</Link>
            <Link href="/login" className="bg-yellow-400 text-emerald-900 px-4 py-1.5 rounded-lg font-medium">Sign in</Link>
          </nav>
        </div>
      </header>

      <section className="bg-gradient-to-br from-emerald-50 to-green-100 py-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <Logo variant="full" size={100} />
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mt-8 mb-4">About Lanka Super</h1>
          <p className="text-xl text-gray-700">
            Sri Lanka&apos;s smart grocery delivery service. Fresh produce, AI-powered shopping, delivered with care.
          </p>
        </div>
      </section>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-12">
        <section>
          <h2 className="text-3xl font-bold text-emerald-700 mb-4">Our Story</h2>
          <p className="text-gray-800 leading-relaxed mb-4">
            Lanka Super was founded in Nawalapitiya with a simple goal: to bring fresh, quality groceries directly to your doorstep without the hassle of crowded stores, long queues, or wasted time. We understand that busy families, working professionals, and elderly customers all need a reliable and convenient way to shop for daily essentials.
          </p>
          <p className="text-gray-800 leading-relaxed">
            What sets us apart is our commitment to combining traditional Sri Lankan grocery shopping with modern technology. From live delivery tracking to our innovative AI Budget Assistant, we&apos;re building the future of grocery shopping in Sri Lanka.
          </p>
        </section>

        <section className="grid md:grid-cols-3 gap-6">
          <Card icon="&#127919;" title="Our Mission">
            To make grocery shopping effortless, affordable, and accessible for every Sri Lankan household.
          </Card>
          <Card icon="&#127793;" title="Our Vision">
            To be Sri Lanka&apos;s most trusted grocery delivery platform, known for freshness, speed, and innovation.
          </Card>
          <Card icon="&#128154;" title="Our Values">
            Quality, transparency, customer care, and supporting local Sri Lankan producers and farmers.
          </Card>
        </section>

        <section className="bg-emerald-50 p-8 rounded-2xl">
          <h2 className="text-2xl font-bold text-emerald-700 mb-6 text-center">Why Choose Lanka Super?</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <Feature icon="&#128666;" title="Fast Delivery">Same-day delivery across Nawalapitiya and surrounding areas.</Feature>
            <Feature icon="&#129373;" title="Fresh Quality">Hand-picked produce sourced daily from local farms and trusted suppliers.</Feature>
            <Feature icon="&#128241;" title="Live Tracking">Track your delivery in real-time on a map from order to doorstep.</Feature>
            <Feature icon="&#129302;" title="AI Budget Assistant">Smart grocery suggestions based on your budget, family size, and needs.</Feature>
            <Feature icon="&#128274;" title="OTP-Secured Delivery">Every delivery confirmed with a one-time password for your security.</Feature>
            <Feature icon="&#128172;" title="Direct Chat">Communicate directly with your delivery partner for special instructions.</Feature>
          </div>
        </section>

        <section className="text-center py-8">
          <h2 className="text-2xl font-bold mb-4 text-gray-900">Ready to start shopping?</h2>
          <Link href="/register" className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-lg font-medium">
            Create your account
          </Link>
        </section>
      </main>
    </div>
  );
}

function Card({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border">
      <div className="text-4xl mb-3" dangerouslySetInnerHTML={{ __html: icon }} />
      <h3 className="font-bold text-lg mb-2 text-gray-900">{title}</h3>
      <p className="text-sm text-gray-700">{children}</p>
    </div>
  );
}

function Feature({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="text-2xl shrink-0" dangerouslySetInnerHTML={{ __html: icon }} />
      <div>
        <p className="font-semibold text-gray-900">{title}</p>
        <p className="text-sm text-gray-700">{children}</p>
      </div>
    </div>
  );
}