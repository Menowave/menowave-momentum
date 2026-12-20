"use client";
import { useEffect, useState } from "react";

const SEEN_KEY = "mm.intro.seen";
const WORDS = [
  { m: "M", rest: "enopause" },
  { m: "M", rest: "omentum" },
  { m: "", rest: "by" },
  { m: "M", rest: "enowave" },
];

/**
 * Suzi's "Mmm" moment (Dec 20 2026): the name shows, the extra letters swoosh away leaving M M M,
 * which turns into "Mmm. So good." First visit only, about 2.5s, tap anywhere to skip, and skipped
 * entirely for people who ask their phone for less motion. Silent: phones block sound until a tap.
 */
export function MmmIntro() {
  // 0 name · 1 letters swoosh away · 2 "Mmm. So good." · 3 fading out · 4 gone
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    let skip = false;
    try {
      skip = !!localStorage.getItem(SEEN_KEY) || matchMedia("(prefers-reduced-motion: reduce)").matches;
      localStorage.setItem(SEEN_KEY, "1");
    } catch {}
    if (skip) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhase(4);
      return;
    }
    const t = [setTimeout(() => setPhase(1), 700), setTimeout(() => setPhase(2), 1400), setTimeout(() => setPhase(3), 2500), setTimeout(() => setPhase(4), 3000)];
    return () => t.forEach(clearTimeout);
  }, []);

  if (phase === 4) return null;
  return (
    <>
      <div
        id="mm-intro"
        aria-hidden
        onClick={() => setPhase(4)}
        className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-[radial-gradient(90%_60%_at_20%_10%,var(--color-sea)_0%,transparent_70%),radial-gradient(80%_60%_at_90%_90%,var(--color-blush)_0%,transparent_70%)] bg-white px-6 transition-opacity duration-500 ${phase === 3 ? "opacity-0" : "opacity-100"}`}
      >
        <div className="relative w-full max-w-md text-center">
          <p
            className={`flex flex-wrap justify-center font-display text-[2rem] font-semibold leading-tight text-plum transition-all duration-500 sm:text-[2.6rem] ${phase >= 2 ? "scale-90 opacity-0" : "opacity-100"}`}
          >
            {WORDS.map((w, i) => (
              <span key={i} className="inline-flex whitespace-nowrap">
                {w.m && <span className={`transition-all duration-500 ${phase >= 1 ? "text-berry" : ""}`}>{w.m}</span>}
                <span
                  className={`inline-block overflow-hidden align-bottom transition-all duration-500 ease-in ${phase >= 1 ? "max-w-0 -translate-y-2 opacity-0 blur-sm" : "max-w-[10ch] opacity-100"}`}
                >
                  {w.rest}
                </span>
                {i < WORDS.length - 1 && <span className={`inline-block transition-all duration-500 ${phase >= 1 ? (w.m ? "w-[0.12em]" : "w-0") : "w-[0.3em]"}`} />}
              </span>
            ))}
          </p>
          {/* sparkly swoosh */}
          <svg
            viewBox="0 0 300 60"
            className={`pointer-events-none absolute -inset-x-8 top-1/2 h-16 w-[calc(100%+4rem)] -translate-y-1/2 transition-all duration-700 ease-out ${phase === 1 ? "translate-x-0 opacity-100" : phase > 1 ? "translate-x-1/3 opacity-0" : "-translate-x-1/3 opacity-0"}`}
          >
            <path d="M5 40 C 80 10, 180 55, 295 15" fill="none" stroke="var(--color-berry)" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />
            {[[60, 22], [140, 38], [220, 20], [270, 12]].map(([x, y], i) => (
              <path key={i} d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2} Z`} fill="var(--color-berry)" opacity="0.7" />
            ))}
          </svg>
          <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-500 ${phase >= 2 ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}>
            <p className="whitespace-nowrap font-display text-[3.4rem] font-semibold leading-none text-berry">Mmm.</p>
            <p className="mt-2 whitespace-nowrap font-display text-[1.5rem] font-semibold text-plum">So good.</p>
          </div>
        </div>
        <p className="absolute bottom-10 text-[0.85rem] text-muted">Tap to skip</p>
      </div>
      {/* Before React loads: hide straight away for returning visitors, so there's no flash. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(localStorage.getItem("${SEEN_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches){document.getElementById("mm-intro").style.display="none"}}catch(e){}`,
        }}
      />
    </>
  );
}
