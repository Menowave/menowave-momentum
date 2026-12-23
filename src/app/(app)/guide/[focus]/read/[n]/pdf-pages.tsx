"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Draws every page of the PDF as an image that fits the screen (pdf.js, legacy build for older
 * iPhones). Pinch zoom is the phone's own. Pages render at 2x for sharp text when zoomed.
 */
export function PdfPages({ src, title, original }: { src: string; title: string; original: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [pages, setPages] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const doc = await pdfjs.getDocument({ url: src, withCredentials: true }).promise;
        if (cancelled) return;
        setPages(doc.numPages);
        const el = box.current!;
        el.innerHTML = "";
        const width = Math.min(el.clientWidth || 390, 900);
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: (width / base.width) * 2 });
          const canvas = document.createElement("canvas");
          canvas.width = vp.width;
          canvas.height = vp.height;
          canvas.setAttribute("role", "img");
          canvas.setAttribute("aria-label", `${title}, page ${i} of ${doc.numPages}`);
          canvas.className = "block h-auto w-full bg-white shadow-sm";
          el.appendChild(canvas);
          await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport: vp }).promise;
          if (i === 1) setState("ready");
        }
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [src, title]);

  return (
    <div>
      {state === "loading" && <p className="px-5 py-10 text-center text-muted">Opening your guide…</p>}
      {state === "error" && (
        <p role="alert" className="px-5 py-10 text-center">
          We couldn&apos;t show it here.{" "}
          <a href={original} className="font-semibold text-berry underline">Open your guide another way</a>. If your phone asks, tap Continue, then use the back arrow to return.
        </p>
      )}
      <div ref={box} className="flex flex-col gap-3 py-3" data-pages={pages} />
    </div>
  );
}
