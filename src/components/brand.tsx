import { EXPERTS, initials, type Expert } from "@/content/experts";

/** Official Menowave three-wave mark (public/brand/menowave-mark.png, from the founders' favicon file). */
export function WaveMark({ size = 32 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/menowave-mark.png" alt="" width={size} height={size} style={{ width: size, height: size }} />;
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <WaveMark size={34} />
      <span className="font-display text-[1.2rem] font-semibold leading-none text-[#2f2440]">
        Menopause Momentum
        <span className="mt-1 block font-sans text-[0.62rem] font-medium uppercase tracking-[0.28em] text-muted">by Menowave</span>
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
    <figure className="flex items-start justify-center gap-4">
      {[jen, suzi].map((p) => {
        const first = p.slug === "jennifer-gilliland" ? "Jen" : "Suzi";
        return (
          <div key={p.slug} className="flex flex-col items-center gap-2">
            {p.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.photo} alt={`${p.name}, Menowave co-founder`} width={144} height={168} className="h-42 w-36 rounded-3xl object-cover shadow-[0_8px_24px_-12px_rgba(43,38,54,0.35)]" />
            ) : (
              <div className="flex h-42 w-36 items-center justify-center rounded-3xl bg-sea px-2 text-center text-[0.8rem] text-muted">Photo of {first} coming soon</div>
            )}
            <figcaption className="text-[0.95rem] font-medium">{first}</figcaption>
          </div>
        );
      })}
    </figure>
  );
}

/** All the Menowave women together: rows of portraits, gently offset like a group photo. */
export function TeamMosaic({ experts = EXPERTS, size = 64 }: { experts?: Expert[]; size?: number }) {
  const rows: Expert[][] = [];
  const pattern = [5, 4, 5];
  let i = 0;
  for (const n of pattern) {
    if (i >= experts.length) break;
    rows.push(experts.slice(i, i + n));
    i += n;
  }
  if (i < experts.length) rows.push(experts.slice(i));
  return (
    <div aria-hidden className="flex flex-col items-center" style={{ gap: size * -0.12 }}>
      {rows.map((row, r) => (
        <div key={r} className="flex justify-center" style={{ marginTop: r ? -size * 0.14 : 0 }}>
          {row.map((e) => (
            <span key={e.slug} className="-mx-1 rounded-full bg-white p-[3px] shadow-[0_6px_16px_-8px_rgba(43,38,54,0.45)]">
              <ExpertAvatar expert={e} size={size} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
