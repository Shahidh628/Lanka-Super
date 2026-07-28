"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

// Add or remove slides here. Drop each image into public/banners/ using these
// filenames (or change the paths below to match). Recommended design size:
// 1920 x 600px (16:5 ratio) so it scales cleanly at any screen width.
const SLIDES: { image: string; href: string }[] = [
  { image: "/banners/banner1.png", href: "/shop" },
  { image: "/banners/banner2.png", href: "/shop" },
  { image: "/banners/banner3.png", href: "/shop" },
];

const ROTATE_MS = 5000;

export default function TopBanner() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (SLIDES.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, ROTATE_MS);
    return () => clearInterval(timer);
  }, []);

  if (SLIDES.length === 0) return null;

  return (
    <div className="relative w-full aspect-[16/5] overflow-hidden bg-white">
      <div
        className="flex h-full transition-transform duration-700 ease-in-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {SLIDES.map((slide, i) => (
          <Link key={i} href={slide.href} className="relative w-full h-full shrink-0">
            <Image
              src={slide.image}
              alt={`Lanka Super promotion ${i + 1}`}
              fill
              priority={i === 0}
              className="object-contain"
              sizes="100vw"
            />
          </Link>
        ))}
      </div>

      {SLIDES.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`w-2.5 h-2.5 rounded-full transition shadow ${i === index ? "bg-emerald-700" : "bg-gray-300"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
