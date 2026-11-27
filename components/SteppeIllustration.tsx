// Плоская иллюстрация: степь, горы, юрта и пунктир маршрута
export default function SteppeIllustration({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 360" className={className} role="img" aria-label="Степь, горы и юрта">
      <rect width="480" height="360" rx="24" fill="#efe6d4" />
      <circle cx="360" cy="92" r="38" fill="#d9a85a" opacity="0.9" />
      <path d="M0 210 L70 140 L120 175 L190 95 L260 170 L320 120 L400 185 L480 140 L480 360 L0 360 Z" fill="#a8b596" />
      <path d="M190 95 L208 116 L196 114 L186 124 L172 112 Z" fill="#f4efe5" />
      <path d="M320 120 L336 138 L326 136 L316 144 L306 134 Z" fill="#f4efe5" />
      <path d="M0 250 C80 215 150 225 230 240 C320 258 390 222 480 232 L480 360 L0 360 Z" fill="#5d7250" />
      <path d="M0 290 C90 270 170 280 250 292 C340 305 410 282 480 288 L480 360 L0 360 Z" fill="#c9b386" />
      <g transform="translate(300 238)">
        <path d="M0 40 L0 18 Q34 -6 68 18 L68 40 Z" fill="#fbf8f2" stroke="#b2643c" strokeWidth="2" />
        <path d="M6 20 Q34 2 62 20" fill="none" stroke="#b2643c" strokeWidth="2" />
        <rect x="27" y="22" width="14" height="18" fill="#b2643c" rx="2" />
        <circle cx="34" cy="6" r="3" fill="#b2643c" />
      </g>
      <path d="M40 330 C110 300 160 320 220 300 S330 280 330 280" fill="none" stroke="#2f4a37" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
      <circle cx="40" cy="330" r="7" fill="#2f4a37" />
      <circle cx="40" cy="330" r="3" fill="#fbf8f2" />
      <path d="M150 300 l-6 -18 a8 8 0 1 1 12 0 z" fill="#b2643c" />
    </svg>
  );
}
