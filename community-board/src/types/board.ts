export const BOARD_CATEGORIES = [
  { id: "prepurchase", label: "매수 전 확인", hint: "새 배를 고르기 전에 알아볼 것" },
  { id: "japan_import", label: "일본 직수입 분석", hint: "새 배를 고르기 전에 알아볼 것" },
  { id: "inspection", label: "검수", hint: "선체·엔진·서류 상태 확인" },
  { id: "contract", label: "계약·명의이전", hint: "계약서, 대금, 등록 절차" },
  { id: "dispute", label: "분쟁·신고", hint: "문제가 생겼을 때 (단정 대신 의심으로)" },
  { id: "delivery", label: "인도", hint: "배를 넘겨받는 과정" },
  { id: "general", label: "자유", hint: "그 밖의 이야기" },
] as const;

export type BoardCategoryId = (typeof BOARD_CATEGORIES)[number]["id"];

export function isBoardCategory(value: unknown): value is BoardCategoryId {
  return BOARD_CATEGORIES.some((c) => c.id === value);
}

export function categoryLabel(id: string): string {
  return BOARD_CATEGORIES.find((c) => c.id === id)?.label ?? "자유";
}

export type VoteValue = 1 | -1;
export type MyVote = VoteValue | 0;

export type BoardPostRow = {
  id: string;
  title: string;
  authorNickname: string;
  authorLevel: number;
  isVerifiedDealer: boolean;
  companyName: string | null;
  viewCount: number;
  commentCount: number;
  upvotes: number;
  downvotes: number;
  netScore: number;
  isPopular: boolean;
  category: string;
  hasImage: boolean;
  hasSpecSheet: boolean;
  createdAt: string;
  myVote: MyVote;
};

export type VoteCounts = Pick<BoardPostRow, "upvotes" | "downvotes" | "netScore" | "isPopular">;

export type VoteResult =
  | { ok: true; counts: VoteCounts; myVote: MyVote }
  | { ok: false; reason: "unauthorized" | "not_found" | "error"; message: string };

export type BoardPostRealtimeRow = {
  id: string;
  title: string;
  authorId: string;
  viewCount: number;
  commentCount: number;
  upvotes: number;
  downvotes: number;
  netScore: number;
  isPopular: boolean;
  createdAt: string;
};

export type DetailCommentItem = {
  id: string;
  content: string;
  upvotes: number;
  createdAt: string;
  votedByMe: boolean;
  author: {
    nickname: string;
    level: number;
    isVerifiedDealer: boolean;
    companyName: string | null;
    dealerSpecialty: string | null;
  };
};

export type AuthState = { ok: boolean; message: string; email?: string } | null;

export const COMMENT_MAX = 500;
export type CommentState = { ok: boolean; message: string; content?: string } | null;

export const POST_TITLE_MAX = 100;
export const POST_CONTENT_MAX = 5000;
export type CreatePostState =
  | { ok: true }
  | { ok: false; message: string; title?: string; content?: string }
  | null;

export const POPULAR_NET_SCORE = 10;
export const BEST_COMMENT_MIN_VOTES = 3;
export const BEST_COMMENT_LIMIT = 2;
