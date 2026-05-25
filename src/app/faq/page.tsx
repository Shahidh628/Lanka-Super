"use client";
import { useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";

const FAQS = [
  { q: "What areas do you deliver to?", a: "We currently deliver to Nawalapitiya and surrounding areas. Coverage is expanding rapidly. You can check delivery availability by entering your address at checkout." },
  { q: "How fast is delivery?", a: "Most orders are delivered within 2-4 hours of placement. During peak hours or for distant locations, delivery may take slightly longer. You can track your delivery live on a map." },
  { q: "How is the delivery fee calculated?", a: "Delivery fees are calculated based on the distance from our store to your location. The base fee starts at Rs. 100, plus Rs. 30 per kilometer, with a minimum of Rs. 150. The exact fee is shown before you confirm your order." },
  { q: "What payment methods are accepted?", a: "We currently accept Cash on Delivery (COD) and online card payments. All online transactions are processed securely." },
  { q: "How does the AI Budget Assistant work?", a: "Enter your total budget, number of people, and what kind of groceries you need. Our AI calculates the delivery fee based on your location, then suggests an optimal basket of products that fits within your remaining budget. You can add all suggested items to your cart with one click." },
  { q: "Is the OTP delivery confirmation secure?", a: "Yes. When your order is out for delivery, we generate a unique 4-digit OTP shown only to you in the app. The delivery partner cannot mark the order as delivered until you share the OTP with them. This ensures the order is delivered to the correct customer." },
  { q: "What if I receive a damaged or wrong product?", a: "We sincerely apologize for any issues. Use the 'Report Issue' button on your order page to inform us. Our team will respond within 24 hours and arrange a replacement or refund as appropriate." },
  { q: "Can I cancel my order?", a: "You can cancel an order before it enters the 'Out for Delivery' status. After that, please contact us directly. Cancelled orders are not charged." },
  { q: "Do you offer same-day delivery?", a: "Yes! Orders placed before 6:00 PM are typically delivered the same day. Orders placed later may be scheduled for the next morning." },
  { q: "Are your products fresh?", a: "Absolutely. We source produce daily from local farms and trusted suppliers. We never sell expired or stale products. If you receive anything that doesn't meet our quality standards, we'll replace it free of charge." },
  { q: "How do I become a delivery partner?", a: "We're always looking for reliable delivery partners. Send us a message through our Contact page with your name, contact details, and vehicle type. Our team will get back to you." },
  { q: "Is my personal information safe?", a: "Yes. We follow strict privacy practices. Your address, phone number, and payment details are encrypted and only used to process your orders. We never share or sell your information." },
];

export default function FAQPage() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-white">
      <header className="bg-emerald-700 text-white py-4">
        <div className="max-w-6xl mx-auto px-6 flex justify-between items-center">
          <Link href="/"><Logo variant="compact" size={40} /></Link>
          <nav className="flex gap-6 text-sm">
            <Link href="/about" className="hover:text-yellow-300">About</Link>
            <Link href="/contact" className="hover:text-yellow-300">Contact</Link>
            <Link href="/faq" className="font-bold border-b-2 border-yellow-300">FAQ</Link>
            <Link href="/login" className="bg-yellow-400 text-emerald-900 px-4 py-1.5 rounded-lg font-medium">Sign in</Link>
          </nav>
        </div>
      </header>

      <section className="bg-gradient-to-br from-emerald-50 to-green-100 py-12">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Frequently Asked Questions</h1>
          <p className="text-lg text-gray-600">Everything you need to know about Lanka Super</p>
        </div>
      </section>

      <main className="max-w-3xl mx-auto px-6 py-12 space-y-3">
        {FAQS.map((f, i) => (
          <div key={i} className="border rounded-xl overflow-hidden bg-white shadow-sm">
            <button onClick={() => setOpen(open === i ? null : i)}
              className="w-full flex justify-between items-center p-5 text-left hover:bg-emerald-50 transition">
              <span className="font-semibold pr-4">{f.q}</span>
              <span className={`text-2xl text-emerald-600 transition-transform ${open === i ? "rotate-45" : ""}`}>+</span>
            </button>
            {open === i && (
              <div className="px-5 pb-5 text-gray-700 leading-relaxed border-t pt-4">
                {f.a}
              </div>
            )}
          </div>
        ))}

        <div className="mt-12 bg-emerald-50 p-6 rounded-2xl text-center">
          <h3 className="font-bold text-lg mb-2">Still have questions?</h3>
          <p className="text-gray-600 mb-4">We&apos;re here to help. Get in touch and we&apos;ll respond within 24 hours.</p>
          <Link href="/contact" className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg font-medium">
            Contact us
          </Link>
        </div>
      </main>
    </div>
  );
}