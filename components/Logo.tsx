// Логотип AYLAN: глобус с континентами, росток, золотая орбита, линии «микросхемы» и искры.
// Векторный, прозрачный фон. variant="dark" — для тёмного фона (светлые контуры).
import { useId } from "react";

export function LogoMark({ size = 48, variant = "light", className = "" }: { size?: number; variant?: "light" | "dark"; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const line = variant === "dark" ? "#e8eef8" : "#0b1220";
  const circuit = variant === "dark" ? "#5fd6ee" : "#0093b4";
  const node = variant === "dark" ? "#0b1220" : "#ffffff";
  const id = (n: string) => `${n}-${uid}`;

  return (
    <svg width={size} height={size} viewBox="0 0 128 128" className={className} role="img" aria-label="AYLAN">
      <defs>
        <linearGradient id={id("gold")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="0.55" stopColor="#f5a524" />
          <stop offset="1" stopColor="#d9801a" />
        </linearGradient>
        <radialGradient id={id("ocean")} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f2fdff" />
          <stop offset="0.55" stopColor="#bdeef8" />
          <stop offset="1" stopColor="#5fcfe6" />
        </radialGradient>
        <linearGradient id={id("land")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fd36b" />
          <stop offset="1" stopColor="#2f9e44" />
        </linearGradient>
        <linearGradient id={id("leaf")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8fdc6f" />
          <stop offset="1" stopColor="#2a8f3c" />
        </linearGradient>
        <clipPath id={id("globe")}>
          <circle cx="64" cy="70" r="33" />
        </clipPath>
      </defs>

      {/* Линии микросхемы */}
      <g fill="none" stroke={circuit} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M88 47 L97 36 L110 36" />
        <path d="M95 57 L104 48 L117 48" />
        <path d="M36 57 L26 57 L22 51 L12 51" />
        <path d="M40 47 L31 39 L20 39" />
      </g>
      <g fill={node} stroke={circuit} strokeWidth="2.2">
        <circle cx="113.5" cy="36" r="3.3" />
        <circle cx="120.5" cy="48" r="3.3" />
        <circle cx="8.5" cy="51" r="3.3" />
        <circle cx="16.5" cy="39" r="3.3" />
      </g>

      {/* Орбита: задняя половина */}
      <ellipse cx="64" cy="72" rx="56" ry="16" transform="rotate(-16 64 72)" fill="none" stroke={`url(#${id("gold")})`} strokeWidth="5" opacity="0.9" />

      {/* Глобус */}
      <circle cx="64" cy="70" r="33" fill={`url(#${id("ocean")})`} />
      <g clipPath={`url(#${id("globe")})`} fill={`url(#${id("land")})`}>
        <path d="M33 50 C40 44 50 47 52 55 C54 63 46 66 48 74 C50 83 44 91 39 98 C34 89 30 80 33 72 C29 66 29 57 33 50Z" />
        <path d="M60 43 C71 38 88 41 97 51 C99 58 92 60 86 58 C80 62 74 58 70 62 C65 58 58 56 60 50Z" />
        <path d="M70 66 C78 64 85 70 83 80 C81 89 75 95 70 102 C65 93 68 85 64 79 C61 73 64 68 70 66Z" />
        <path d="M89 74 C94 72 99 76 97 82 C93 84 89 80 89 74Z" />
      </g>
      <ellipse cx="51" cy="55" rx="10" ry="5.5" transform="rotate(-30 51 55)" fill="#ffffff" opacity="0.45" />
      <circle cx="64" cy="70" r="33" fill="none" stroke={line} strokeWidth="2.4" />

      {/* Орбита: передняя половина поверх глобуса */}
      <path d="M10.2 87.4 A56 16 -16 0 0 117.8 56.6" fill="none" stroke={`url(#${id("gold")})`} strokeWidth="5.5" strokeLinecap="round" />

      {/* Росток */}
      <path d="M64 37 C64 33 64 30 64.5 27" fill="none" stroke={line} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M64 31 C55 31 47 25 45 16 C55 14 63 20 64 31Z" fill={`url(#${id("leaf")})`} stroke={line} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M64.5 28 C70 21 80 18 89 22 C83 31 73 34 64.5 28Z" fill={`url(#${id("leaf")})`} stroke={line} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M62.5 29.5 C57 26 52 22 48.5 18" fill="none" stroke="#e9f8de" strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
      <path d="M66.5 27.5 C72 25 78 23 85 23" fill="none" stroke="#e9f8de" strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />

      {/* Искры */}
      <g fill="#f5a524" stroke={line} strokeWidth="1.4" strokeLinejoin="round">
        <path d="M104 78 L106 84 L112 86 L106 88 L104 94 L102 88 L96 86 L102 84Z" />
        <path d="M22 86 L23.6 90.4 L28 92 L23.6 93.6 L22 98 L20.4 93.6 L16 92 L20.4 90.4Z" />
      </g>
    </svg>
  );
}

export default function Logo({ size = 44, variant = "light", withText = true, textClass = "" }: {
  size?: number; variant?: "light" | "dark"; withText?: boolean; textClass?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} variant={variant} />
      {withText && (
        <span className={`font-serif font-semibold tracking-tight ${variant === "dark" ? "text-paper" : "text-ink"} ${textClass}`}>
          AYL<span className="text-moss">A</span>N
        </span>
      )}
    </span>
  );
}
