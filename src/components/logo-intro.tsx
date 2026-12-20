"use client";
import { useEffect, useState } from "react";
import { WaveMark } from "@/components/brand";

const SEEN_KEY = "mm.intro.seen";

/**
 * First-visit moment (Suzi, Dec 20 2026): the name gently flows into the Menowave mark, then the
 * page appears. About 2 seconds, tap to skip, never for people who ask for less motion, never twice.
 */
export function LogoIntro() {
  // 0 name · 1 name flows into the mark · 2 fading out · 3 gone
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    let skip = false;
    try {
      skip = !!localStorage.getItem(SEEN_KEY) || matchMedia("(prefers-reduced-motion: reduce)").matches;
      localStorage.setItem(SEEN_KEY, "1");
    } catch {}
    if (skip) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhase(3);
      return;
    }
    const t = [setTimeout(() => setPhase(1), 800), setTimeout(() => setPhase(2), 1900), setTimeout(() => setPhase(3), 2400)];
    return () => t.forEach(clearTimeout);
  }, []);

  if (phase === 3) return null;
  return (
    <>
      <div
        id="mm-intro"
        aria-hidden
        onClick={() => setPhase(3)}
        className={`fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-linen px-6 transition-opacity duration-500 ${phase === 2 ? "opacity-0" : "opacity-100"}`}
      >
        <div className="relative flex h-40 w-full max-w-sm items-center justify-center">
          <p
            className={`absolute text-center font-display text-[2.1rem] leading-tight text-plum transition-all duration-[900ms] ease-in-out ${phase >= 1 ? "scale-[0.25] opacity-0 blur-[6px]" : "scale-100 opacity-100"}`}
          >
            Menopause Momentum
            <span className="mt-2 block font-sans text-[0.8rem] uppercase tracking-[0.3em] text-muted">by Menowave</span>
          </p>
          <span className={`absolute transition-all duration-[900ms] ease-out ${phase >= 1 ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}>
            <WaveMark size={88} />
          </span>
        </div>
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
