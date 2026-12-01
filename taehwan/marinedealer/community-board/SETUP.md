# community-board 실행 준비 (2026-11-26)

코인판 스타일 실시간 게시판 `/board`. 아직 DB에 연결해 돌려 보지 않았다 — 타입 검사(`tsc --noEmit`)와 lint만 통과.

1. `.env.example`을 `.env`로 복사하고 진짜 값을 넣는다 (`.env`는 git에 안 올라감).
2. DB에 표 만들기: `npx prisma migrate dev --name board` → `users`, `board_posts`, `post_votes` 표가 생긴다.
3. Supabase 실시간 켜기 (SQL 편집기): `alter publication supabase_realtime add table board_posts;`
4. `npm run dev` → http://localhost:3000/board

- 로그인: Supabase Auth의 user.id = Prisma `User.id`. 로그인 화면은 아직 없다 [다음 할 일]. 로그인 안 하면 추천 버튼이 "로그인하면 추천할 수 있어요" 알림을 띄운다.
- 인기글: 순추천(추천−비추천) 10 이상이면 자동으로 올라간다 [설계 가정] — `src/types/board.ts`의 `POPULAR_NET_SCORE`.
- `prisma init`이 `.claude/skills`, `.agents/skills`, `.windsurf`, `skills-lock.json`에 Prisma 공식 스킬을 자동으로 받아 왔다. 우리가 시킨 것이 아니다. 필요 없으면 지운다 [팀 결정].
