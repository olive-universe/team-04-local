# 요트·보트 모델 데이터셋 출처 점검 (확인일: 2026-11-30)

목적: 크루저 요트·낚시 보트·레저보트 모델 3,000~5,000개 + 시장가 데이터셋을 만들 때 자동 수집이 허용되는 출처가 있는지 확인.
방침: 출처 규칙 우선. 약관이 금지하면 받지 않는다. 출처 없는 숫자는 쓰지 않는다.

## 1. 수집 금지 확인됨 (받지 않음)

| 출처 | 근거 | 확인 내용 |
|---|---|---|
| sailboatdata.com | https://sailboatdata.com/legal/ | "downloading parts or all of the database, is strictly prohibited" / "you may not automate access to the site" |
| sailboatdata.com | https://sailboatdata.com/terms-and-conditions/ | 복사·재배포·다운로드·상업화 불허 취지 |
| sailboatdata.com | https://www.sailboatdata.com/robots.txt | 일반 크롤러 Allow이나 `Content-Signal: ai-train=no`, ClaudeBot·GPTBot 등 AI 크롤러 전체 차단 |
| boattrader.com, yachtworld.com | 자동 요청에 HTTP 403 | 접근 차단. 우회하지 않음. 약관은 직접 열어 확인하지 못함 [확인 필요: 약관 문구] |

## 2. 공개 데이터셋 후보 (Hugging Face) · 쓰기 어려움

| 후보 | 확인 내용 | 판정 |
|---|---|---|
| https://huggingface.co/datasets/cristianexer/hullscope-yachts | 라이선스 CC-BY-NC-4.0, 1,000건 미만, 3D 모델 중심(Sunseeker·Princess 20여 종) | 규모 부족 |
| https://huggingface.co/datasets/cringgaard/boats_dataset | 접근 제한(로그인 필요). 파일명에 boat24가 보임 | 출처·약관 불명, 접근 불가 |
| https://huggingface.co/datasets/Telecom-BGDAI/boats | 설명 없음, 라이선스 표시 없음 | 출처를 밝힐 수 없어 쓰지 않음 |

## 3. 열지 못한 것
- Wikidata SPARQL 조회는 응답이 비어 있었다. [확인 필요: Wikidata에 보트 모델 항목이 얼마나 있는지]
- NADA Guides, BUC, 제조사 공식 사이트: robots.txt가 열리는 것까지만 확인. 약관·수집 허용 여부는 아직 읽지 않음. [확인 필요]

## 가설
- 가설: 개방 라이선스로 모델 3,000개 + 시장가를 함께 주는 곳은 거의 없을 것이다. 그러면 제조사 공식 라인업(제원 중심)은 모을 수 있어도 가격은 대부분 null이 된다.

## 2026-11-30 보강

앞 절의 [확인 필요]를 직접 열어 확인한 결과.

### 시장가 출처
| 출처 | 근거 URL | 확인 내용 |
|---|---|---|
| BUC | https://www.buc.com/index.cfm?fuseaction=terms | "You agree not to reproduce, duplicate, copy, sell, resell or exploit any portion of the Service ... without express written permission" / 금지 행위에 "(l) unauthorized automation of our services and/or websites" 포함. 수집 금지 |
| NADA Guides 보트 | https://www.nadaguides.com/Boats | 요청이 https://www.nada.org/Boats 로 넘어가 404. 보트 가격 페이지를 열지 못함. [확인 필요: 현재 보트 시세 서비스 위치] |
| NADA 이용 조건 | https://www.nada.org/nada/legal-disclaimer-privacy-notice-accessibility-and-conditions-use | 수집을 직접 언급한 문장은 찾지 못함. 보트 시세 페이지를 못 열었으므로 판단 보류 |

### 제조사 공식 사이트
| 출처 | 근거 URL | 확인 내용 |
|---|---|---|
| Brunswick (Sea Ray, Boston Whaler 등) | https://www.brunswick.com/terms-of-use | 금지 행위: 'Access the Sites using any unauthorized "robot," "spider," "scraper" or other automated means.' 수집 금지 |
| Grady-White | https://www.gradywhite.com/terms-of-use/ | "no portion of the Website may be copied, reproduced, transmitted, derived, or otherwise used for any purpose without the prior written permission" 수집 금지 |
| Sunseeker | https://www.sunseeker.com/pages/website-terms-and-conditions | "may print off one copy, and may download extracts ... for your personal use" 개인 용도만 허용. 데이터셋 구축은 해당 안 됨 |
| Bennington | (확인 못 함) | www.bennington.com이 다른 사이트로 연결됨. [확인 필요: 공식 도메인] |

### 개방 데이터
- Wikidata SPARQL은 열린다(HTTP 200). 선박 관련 클래스(Q1229765) 하위 인스턴스가 224761건이었으나, 개별 선박이 대부분일 것으로 보이며 제조사·모델 시장가 정보는 없을 것이다. 가설: 상품 모델 목록으로는 쓸 수 없다. [확인 필요: 클래스 구성]

### 결론 (확인일 2026-11-30)
- 접근 가능한 곳 중 자동 수집이 허용되고 시장가를 주는 출처는 찾지 못했다.
- 따라서 모델 3,000개 + 출처 있는 시장가 데이터셋은 현재 방법으로 만들 수 없다.
