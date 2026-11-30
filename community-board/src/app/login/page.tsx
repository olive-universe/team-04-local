import { connection } from "next/server";
import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/features/auth/login-form";
import { safeNextPath } from "@/lib/safe-input";

export const metadata: Metadata = { title: "로그인" };

async function LoginWithNext({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  await connection();
  const { next } = await searchParams;
  const raw = Array.isArray(next) ? next[0] : next;
  return <LoginForm next={safeNextPath(raw)} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-10">
      <h1 className="mb-4 text-lg font-bold">로그인</h1>
      <Suspense fallback={<p className="text-sm text-slate-600">잠깐만요…</p>}>
        <LoginWithNext searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
