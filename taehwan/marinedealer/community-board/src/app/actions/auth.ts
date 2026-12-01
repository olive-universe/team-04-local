"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthState } from "@/types/board";
import { safeNextPath } from "@/lib/safe-input";

const PASSWORD_MIN = 8;

function readCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

/** 이메일·비밀번호로 로그인. 성공하면 /board로 이동 */
export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) return { ok: false, message: "이메일과 비밀번호를 적어 주세요.", email };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // 이메일이 없는지 비밀번호가 틀렸는지는 일부러 알려 주지 않음
    return { ok: false, message: "이메일 또는 비밀번호가 맞지 않아요.", email };
  }
  redirect(safeNextPath(formData.get("next")));
}

/** 가입. 이메일 확인이 켜져 있으면 세션이 바로 안 생기므로 안내 메시지를 돌려줌 */
export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  if (!email) return { ok: false, message: "이메일을 적어 주세요.", email };
  if (password.length < PASSWORD_MIN) {
    return { ok: false, message: `비밀번호는 ${PASSWORD_MIN}자 이상이어야 해요.`, email };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { ok: false, message: "가입하지 못했어요. 이메일을 확인하고 다시 해 주세요.", email };

  if (!data.session) {
    return { ok: true, message: "확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요." };
  }
  redirect(safeNextPath(formData.get("next")));
}

/** 로그아웃 */
export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/board");
}
