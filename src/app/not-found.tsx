import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-xl px-5 py-16 text-center">
      <h1 className="text-[2.01rem]">We couldn&apos;t find that page.</h1>
      <Link href="/" className="mt-4 inline-block min-h-12 py-3 font-semibold text-berry underline">Go home</Link>
    </main>
  );
}
