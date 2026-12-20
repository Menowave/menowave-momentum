import type { FocusKey } from "@/content/focuses";

/** Simple line icons for each focus, in brand colors on a soft tile. Decorative: hidden from screen readers. */
const PATHS: Record<FocusKey, string> = {
  // dumbbell
  fitness: "M6 9v6M18 9v6M3 10.5v3M21 10.5v3M6 12h12",
  // breath / calm waves
  nervous: "M3 9c3-3 6-3 9 0s6 3 9 0M3 15c3-3 6-3 9 0s6 3 9 0",
  // moon
  sleep: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z",
  // light bulb
  mindset: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z",
  // apple
  nutrition: "M12 7c-1.5-1.5-6-1.5-6.5 3S7 20 9.5 20c1 0 1.5-.5 2.5-.5s1.5.5 2.5.5C17 20 19 14.5 18.5 10S13.5 5.5 12 7Zm0 0c0-2 1-3.5 2.5-4",
  // flower
  hormones: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0 0V4m0 11v5m3-8h5M4 12h5m5.1-2.1 3.5-3.5M6.4 17.6l3.5-3.5m4.2 0 3.5 3.5M6.4 6.4l3.5 3.5",
  // two hearts / connection
  relationships: "M9 19s-6-3.6-6-8.2A3.3 3.3 0 0 1 9 9a3.3 3.3 0 0 1 6 1.8M15 21s5-3 5-6.8a2.8 2.8 0 0 0-5-1.6 2.8 2.8 0 0 0-5 1.6",
  // sun
  emotional: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4",
  // coin stack
  finances: "M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3Zm-8 3v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5",
};

const TONES: Record<FocusKey, string> = {
  fitness: "bg-sea text-[#1f7f8a]",
  nervous: "bg-mist text-[#5d5689]",
  sleep: "bg-mist text-[#5d5689]",
  mindset: "bg-blush text-berry",
  nutrition: "bg-sea text-[#1f7f8a]",
  hormones: "bg-blush text-berry",
  relationships: "bg-blush text-berry",
  emotional: "bg-sea text-[#1f7f8a]",
  finances: "bg-mist text-[#5d5689]",
};

export function FocusIcon({ focus, size = 44 }: { focus: FocusKey; size?: number }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-2xl ${TONES[focus]}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" width={size * 0.55} height={size * 0.55} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={PATHS[focus]} />
      </svg>
    </span>
  );
}
