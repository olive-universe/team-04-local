"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signIn, signUp } from "@/app/actions/auth";
import type { AuthState } from "@/types/board";

export function LoginForm({ next = "/board" }: { next?: string }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    mode === "signin" ? signIn : signUp,
    null,
  );
  const isSignup = mode === "signup";

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium">
          이메일
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state?.email}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium">
          비밀번호{isSignup && " (8자 이상)"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={isSignup ? 8 : undefined}
          autoComplete={isSignup ? "new-password" : "current-password"}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      {state && (
        <p role="alert" className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-navy px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {pending ? "잠깐만요…" : isSignup ? "가입하기" : "로그인"}
      </button>

      <div className="flex justify-between text-sm text-slate-600">
        <button type="button" onClick={() => setMode(isSignup ? "signin" : "signup")} className="underline">
          {isSignup ? "이미 계정이 있어요" : "처음이에요 (가입)"}
        </button>
        <Link href="/board" className="underline">
          게시판으로
        </Link>
      </div>
    </form>
  );
}
