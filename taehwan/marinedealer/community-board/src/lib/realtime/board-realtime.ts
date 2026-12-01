import type { RealtimeChannel, RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { BoardPostRealtimeRow } from "@/types/board";

type Handlers = {
  onInsert?: (row: BoardPostRealtimeRow) => void;
  onUpdate?: (row: BoardPostRealtimeRow) => void;
  onDelete?: (id: string) => void;
};

/**
 * board_posts 표의 바뀐 줄(새 글·추천 수·조회수·댓글 수)을 실시간으로 받음.
 * 돌려주는 함수를 부르면 구독을 끊음 (useEffect 정리 함수로 쓰기).
 * 쓰려면 Supabase에서 board_posts를 Realtime publication에 넣어야 함 (README 참고).
 */
export function subscribeToBoardPosts(handlers: Handlers): () => void {
  const supabase = getSupabaseBrowserClient();
  const channel: RealtimeChannel = supabase
    .channel("board_posts_changes")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "board_posts" },
      (payload: RealtimePostgresChangesPayload<BoardPostRealtimeRow>) => {
        if (payload.eventType === "INSERT") handlers.onInsert?.(payload.new);
        else if (payload.eventType === "UPDATE") handlers.onUpdate?.(payload.new);
        else if (payload.eventType === "DELETE" && payload.old.id) handlers.onDelete?.(payload.old.id);
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
