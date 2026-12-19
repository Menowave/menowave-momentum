import { EXPERTS, initials, type Expert } from "@/content/experts";

/**
 * PLACEHOLDER mark. The approved thick teal/purple/pink three-stroke favicon and wordmark
 * must replace this before launch (drop files into public/brand/ and swap here).
 */
export function WaveMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path d="M3 10c4-4 8-4 13 0s9 4 13 0" stroke="#65D3DF" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M3 17c4-4 8-4 13 0s9 4 13 0" stroke="#9089B2" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M3 24c4-4 8-4 13 0s9 4 13 0" stroke="#C85878" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <WaveMark />
      <span className="font-display text-[1.05rem] font-semibold leading-tight">
        Menopause Momentum
        <span className="block text-[0.75rem] font-medium text-muted">by Menowave</span>
      </span>
    </span>
  );
}

/** Thin wave, used only as a subtle progress accent. */
export function SkinnyWave({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 12" className={className} aria-hidden preserveAspectRatio="none">
      <path d="M0 6c10-6 20-6 30 0s20 6 30 0 20-6 30 0 20 6 30 0" stroke="currentColor" strokeWidth="2" fill="none" />
    </svg>
  );
}

export function ExpertAvatar({ expert, size = 56 }: { expert: Expert; size?: number }) {
  if (expert.photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={expert.photo} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-mist font-display font-semibold text-plum"
      style={{ width: size, height: size, fontSize: size * 0.34 }}
    >
      {initials(expert.name)}
    </span>
  );
}

export function FounderPhotos() {
  const jen = EXPERTS.find((e) => e.slug === "jennifer-gilliland")!;
  const suzi = EXPERTS.find((e) => e.slug === "suzi-barrett")!;
  return (
    <figure className="flex items-end justify-center gap-4">
      {[jen, suzi].map((p) => (
        <div key={p.slug} className="flex flex-col items-center gap-2">
          <div className="flex h-36 w-32 items-center justify-center rounded-3xl bg-sea text-center text-[0.8rem] text-muted">
            {p.photo ? null : <span className="px-2">Photo of {p.name.split(" ")[0]} coming soon</span>}
          </div>
          <figcaption className="text-[0.9rem] font-medium">{p.name.split(" ")[0] === "Jennifer" ? "Jen" : "Suzi"}</figcaption>
        </div>
      ))}
    </figure>
  );
}
