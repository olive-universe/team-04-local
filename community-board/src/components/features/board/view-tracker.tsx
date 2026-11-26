"use client";

import { useEffect } from "react";
import { increaseViewCount } from "@/app/actions/board-comment";

/** 글 화면이 열리면 조회수를 한 번 올림. 같은 탭에서 새로 고쳐도 다시 올리지 않음 */
export function ViewTracker({ postId }: { postId: string }) {
  useEffect(() => {
    const key = `viewed:${postId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    void increaseViewCount(postId);
  }, [postId]);
  return null;
}
