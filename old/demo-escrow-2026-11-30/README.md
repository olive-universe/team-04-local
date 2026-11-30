# 가상 에스크로 시연 화면 (앱에서 뺌)

2026-11-30 기능 줄이기로 `community-board`에서 옮겼다. 발표용 시연 화면이었고, 앱은 결제·예치·환불을 제공하지 않는다.

- `app-demo/escrow/page.tsx` → 원래 `community-board/src/app/demo/escrow/page.tsx` (주소 `/demo/escrow`)
- `components/escrow-demo.tsx` → 원래 `community-board/src/components/features/demo/escrow-demo.tsx`

되살리려면 두 폴더를 원래 자리로 `git mv`로 되돌린다. 근거 설계안은 `old/operations-standard-escrow-2026-11-30.md` 2절이다.
