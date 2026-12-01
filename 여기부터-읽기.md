# 여기부터 읽기 · 폴더 길잡이

마린딜러와 커뮤니티 작업을 찾기 쉬운 순서로 모았습니다. 영문 경로는 프로그램이 쓰는 주소라 유지하고, 이 안내에서 한글 이름으로 연결합니다.

## 커뮤니티 앱

1. [커뮤니티 앱 안내](community-board/README.md)에서 실행 위치를 확인합니다.
2. [작업 규칙](community-board/AGENTS.md)을 읽습니다.
3. [앱 코드](community-board/src/)와 [DB 관련 폴더](community-board/prisma/)에서 작업합니다. 현재 수정 중인 파일이 많으므로 기존 변경을 덮어쓰지 않습니다.

## 마린딜러 기획·시제품

1. [마린딜러 인계서](marine-dealer/HANDOFF.md)에서 현재 상태와 한계를 확인합니다.
2. [기존 시제품](marine-dealer/index.html)과 [운영 기준서](marine-dealer/operations-standard.md)를 봅니다.
3. [고객 불편](journey/pain-top3.md) → [거래 단계 지도](valuechain/map.md) → [사업 캔버스 v2](bm/canvas.html) → [시나리오](taehwan/spec/scenario.md) 순서로 기획 근거를 따라갑니다.

캔버스와 시나리오는 최근 재구성한 개인 초안입니다. 고객 인터뷰·제휴·팀 최종 합의를 마친 결과로 읽지 않습니다.

## 폴더별 한글 이름

| 실제 폴더 | 쉬운 이름 | 처리 |
|---|---|---|
| `community-board/` | 커뮤니티 웹앱 | 작업 중인 코드 유지 |
| `marine-dealer/` | 기존 마린딜러 시제품 | 앱·운영 기준 유지 |
| `bm/` | 사업 모델 | 캔버스 초안 |
| `journey/` | 고객 여정 | 불편 근거 |
| `ax/` | AI 기획 | 역할·위험 점검 |
| `valuechain/` | 거래 단계 지도 | 현재 주제 근거 |
| `taehwan/` | 개인 실습 문서 | 시나리오 |
| `research/` | 조사 노트 | [주제별 안내](research/README.md)에서 구분 |
| `inputs/`, `prompts/` | 현재 VOC·마린딜러 프롬프트 | 현재 주제 파일만 유지 |
| `src/`, `prisma/` | 별도 코드·DB 파일 | 참조 관계 확인 전 유지 |
| `.agents/`, `.claude/`, `.tmp/` | 도구·작업 기록 | 숨김 폴더 유지 |

## 이름만 보고 열기

| 찾는 문서 | 실제 파일 |
|---|---|
| 현재 프로젝트 규칙 | [CLAUDE.md](CLAUDE.md) |
| 14일차 강의 묶음 | [14일차 정리](research/day14-2026-11-30/README.md) |

기존 코드의 이름은 경로를 바꾸면 실행이 멈출 수 있어 유지했습니다. 지난 주제 자료는 요청에 따라 삭제했습니다. 기존 문서 안의 과거 경로는 더는 열리지 않을 수 있습니다.
