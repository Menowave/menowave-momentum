import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PublicShell } from "@/components/shell";
import { getViewer } from "@/server/viewer";
import { SignInForm } from "./signin-form";

export const metadata: Metadata = { title: "Sign in" };

const safeNext = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/today");

export default async function SignIn({ searchParams }: PageProps<"/signin">) {
  const { next, error } = await searchParams;
  const dest = safeNext(next);
  if (await getViewer()) redirect(dest);
  return (
    <PublicShell onSignIn>
      <SignInForm next={dest} linkError={error === "link"} />
    </PublicShell>
  );
}
