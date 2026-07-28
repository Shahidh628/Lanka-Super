import Image from "next/image";

type Props = {
  variant?: "full" | "icon" | "compact";
  size?: number;
  className?: string;
  showText?: boolean;
  onDark?: boolean;
};

export default function Logo({ variant = "compact", size = 40, className = "", showText = true, onDark = false }: Props) {
  if (variant === "icon") {
    return (
      <Image src="/logo.png" alt="Lanka Super" width={size} height={size}
        className={`rounded-md object-cover ${className}`} priority />
    );
  }

  if (variant === "full") {
    return (
      <div className={`flex flex-col items-center gap-3 ${className}`}>
        <Image src="/logo.png" alt="Lanka Super" width={size * 2} height={size * 2}
          className="rounded-xl object-cover" priority />
        {showText && (
          <p className="text-emerald-700 font-medium" style={{ fontSize: size * 0.3, letterSpacing: "2px" }}>
            ONLINE GROCERY DELIVERY
          </p>
        )}
      </div>
    );
  }

  // compact (default) - text color adapts to background
  const textColor = onDark ? "text-white" : "text-emerald-700";
  const accentColor = onDark ? "text-yellow-300" : "text-yellow-600";

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Image src="/logo.png" alt="Lanka Super" width={size} height={size}
        className="rounded-md object-cover" priority />
      {showText && (
        <span className={`font-bold leading-tight ${textColor}`} style={{ fontSize: size * 0.5 }}>
          Lanka <span className={accentColor}>Super</span>
        </span>
      )}
    </div>
  );
}