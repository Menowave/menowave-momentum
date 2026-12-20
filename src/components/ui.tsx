import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-[1rem] font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const variants = {
  primary: "bg-berry text-white shadow-[0_14px_30px_-16px_rgba(70,63,110,0.75)] hover:bg-berry-dark",
  secondary: "bg-white/80 text-plum border border-line hover:border-berry hover:text-berry",
  ghost: "text-berry underline underline-offset-4 hover:text-berry-dark px-2",
};

type Variant = keyof typeof variants;

export function Button({ variant = "primary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function ButtonLink({ variant = "primary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function Card({ tone = "white", className = "", children }: { tone?: "white" | "mist" | "sea" | "blush"; className?: string; children: ReactNode }) {
  const tones = {
    white: "bg-white/80 border border-white shadow-[0_10px_30px_-22px_rgba(47,36,64,0.45)] backdrop-blur-sm",
    mist: "bg-mist/85 border border-white/70",
    sea: "bg-sea/85 border border-white/70",
    blush: "bg-blush/85 border border-white/70",
  };
  return <div className={`rounded-[1.75rem] p-5 sm:p-6 ${tones[tone]} ${className}`}>{children}</div>;
}

/** Short explicit instruction shown next to a control (handoff section 2). */
export function Hint({ children }: { children: ReactNode }) {
  return <p className="text-[0.9rem] text-muted">{children}</p>;
}

export function PageTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-6">
      {eyebrow && <p className="mb-2 text-[0.75rem] font-medium uppercase tracking-[0.24em] text-rose">{eyebrow}</p>}
      <h1 className="text-[2.2rem] sm:text-[2.5rem]">{title}</h1>
      {children && <div className="mt-2 text-muted">{children}</div>}
    </header>
  );
}

export function StagingFlag({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-pink bg-blush px-3 py-2 text-[0.85rem] text-plum">
      <strong>Staging note:</strong> {children}
    </p>
  );
}

export function Lock({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`h-5 w-5 ${className}`} fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
