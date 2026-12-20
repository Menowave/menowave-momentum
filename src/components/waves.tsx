/** Light, slow brand-colored waves (turquoise, lavender, pink). Still when she prefers reduced motion. */
export function Waves({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 120" preserveAspectRatio="none" className={`pointer-events-none w-full ${className}`}>
      <path className="motion-safe:animate-[swell_9s_ease-in-out_infinite]" d="M-40 70 C 40 40, 140 100, 220 70 S 380 40, 460 70 V120 H-40Z" fill="#65d3df" fillOpacity="0.18" />
      <path className="motion-safe:animate-[swell_12s_ease-in-out_infinite_reverse]" d="M-40 85 C 60 60, 150 110, 240 85 S 380 60, 460 85 V120 H-40Z" fill="#9089b2" fillOpacity="0.16" />
      <path className="motion-safe:animate-[swell_15s_ease-in-out_infinite]" d="M-40 100 C 50 85, 160 115, 260 100 S 380 85, 460 100 V120 H-40Z" fill="#c85878" fillOpacity="0.12" />
    </svg>
  );
}

/** Shown only while the next page is already loading: never adds wait. */
export function WaveLoading() {
  return (
    <div role="status" className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <svg aria-hidden viewBox="0 0 120 40" className="h-10 w-32">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            d="M0 20 C 15 8, 30 8, 45 20 S 75 32, 90 20 S 120 8, 135 20"
            fill="none"
            stroke={["#65d3df", "#9089b2", "#c85878"][i]}
            strokeOpacity="0.7"
            strokeWidth="2.5"
            strokeLinecap="round"
            transform={`translate(${-10 + i * 0} ${i * 6 - 6})`}
            className="motion-safe:animate-[swell_2.4s_ease-in-out_infinite]"
            style={{ animationDelay: `${i * 0.25}s` }}
          />
        ))}
      </svg>
      <span className="sr-only">Loading</span>
    </div>
  );
}
