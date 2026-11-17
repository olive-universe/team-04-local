# TP-STUDIO 부족한 부분 점검

확인한 날짜: 2026-11-17 · 대상: https://github.com/taehwan2450-wq/TP-STUDIO (비공개) main `c550f64`
방법: 로컬 실행(Node 26.13.1, `npm run dev` → http://127.0.0.1:5173), 자동 검사 직접 실행, Chrome으로 화면·링크 확인, gh로 CI·PR 확인. 코드는 고치지 않음.

## 1. 직접 돌려 본 자동 검사

| 검사 | 결과 |
|---|---|
| `npm ci` | 성공 (515 패키지) |
| `npx tsc --noEmit` | 오류 0 |
| `npm test` (Vitest) | 13 파일 · 111 테스트 통과 |
| `npm run test:operations` | 29 통과 · 0 실패 |
| `npm run build` | 성공 (사전 렌더링 완료) |
| `npm run lint` | 표시 14,695건 중 14,688건이 `Delete ␍` (Windows 줄바꿈). 이 PC가 `core.autocrlf=true`라 생긴 것 → 실제 코드 오류 0, 경고 7 (react-refresh 6, useEffect 의존성 1) |
| `npm audit --omit=dev` | 운영 의존성 취약점 0 |
| `npm audit` (개발 포함) | moderate 7 (High/Critical 0). PR #48 minimatch 패치가 열려 있음 |

V8.3_VERIFICATION.md(2026-11-02)는 "lint·typecheck·build·test 미검증"이었음 → 이번에 처음 실측.

## 2. 화면 (Chrome, 로컬 dev)
- 메인·데모 3종·/portfolio·/packages·/orders·/terms·/privacy: 360px에서 가로 넘침 0, 깨진 이미지 0, h1 1개씩. 메인 내부 링크 14개 모두 200.
- 콘솔 오류 없음. 이미지 alt 누락 0.
- 상담: 폼 꺼짐(`formEnabled:false`), 전화·문자(tel/sms) 안내만 → 설계대로.
- 메인에서 높이 32px 미만 링크·버튼 17개 [확인 필요: 실제 터치하기 불편한지 실기기 확인]

## 3. 부족한 부분 (중요한 순)

### A. 자동 검사(CI)가 돌지 않음 — 가장 급함
- GitHub Actions 실패 이유: "The job was not started because recent account payments have failed or your spending limit needs to be increased" (gh run 44016754426 annotation).
- main 최근 3번 push(#53, #54 병합 포함) 모두 3~5초 만에 실패 = 검사 없이 병합됨.
- 비공개 저장소라 Actions 사용량이 유료 한도에 걸린 것으로 보임 [확인 필요: GitHub Settings → Billing & plans].
- 릴리스 게이트 문서(docs/V8.3_RELEASE_GATES.md)는 "실제 CI 실행 ID·결론 기록"을 병합 조건으로 둠 → 지금은 조건을 못 채움.

### B. 열린 PR 14개가 쌓여 있음
- 대부분 Draft. 결제 잠금(#44), 계약 수락 원자성(#45), 관리자 설정(#46), 상담 상태(#43), 마케팅 동의(#42), 관리자 개인정보 세션(#49·#50), 개인정보 방침 게이트(#58), 의존성(#48), CI(#60·#61), 데모(#33·#35) 등.
- 보안·개인정보 수정이 main에 안 들어간 상태. CI가 안 돌아 병합 판단 근거도 없음.

### C. 실제 영업에 필요한 정보가 비어 있음 (src/config/site.ts)
- `email: ""`, `kakaoUrl: ""`, 사업자 `registrationNumber: ""`, `address: ""` → 푸터에 사업자 정보가 안 나옴.
- `formEnabled:false`, `privacyPolicyFinalized:false`, `indexable:false`(robots noindex) → 검색에 안 잡히고 온라인 문의 불가.
- 가격(290,000 / 590,000 / 990,000원)은 README에 "판매가 미확정 예시"로 적혀 있음.
- 서비스·환불 안내와 개인정보처리방침이 "초안".

### D. 공개(배포) 준비 안 됨
- OG 이미지 주소가 `tp-studio-private-preview.vercel.app` (임시 미리보기 도메인). canonical 링크 없음.
- README 공개 절차 1~9단계(도메인, 호스팅 플랜, Resend 메일, Turnstile, HTTPS, 환경변수)가 모두 미완료로 기록됨.
- README가 말하는 `.env.example`이 저장소에 없음.

### E. 아직 아무도 측정 안 한 것 (문서 기준)
- Lighthouse 점수, 실제 iPhone/Android·Safari, 스크린리더, 실제 메일 수신, Toss 샌드박스 결제, 서버 DB 백업·복원 (README, QA.md, MASTER_V3_REVIEW.md I절, design-qa.md "final result: blocked").
- 실제 고객 사례·작업 사진 없음: 포트폴리오 3개 모두 "자체 제작 콘셉트 데모"로 표시.

## 4. 참고
- 이 PC에서 lint를 깨끗하게 보려면 줄바꿈 설정 정리가 필요 (예: 저장소에 `.gitattributes`로 LF 고정) — 가설: 코덱스·Lovable 쪽은 LF라서 문제가 안 보였을 수 있음.
- AGENTS.md: Lovable과 연결된 저장소. force push·이미 올린 커밋 고쳐쓰기 금지.
