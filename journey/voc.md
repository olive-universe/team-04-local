# VOC · 마린딜러 (11일차 3교시)

- 작성: 전태환 작업 폴더 · 2026-11-25
- 읽은 파일: `inputs/marine_voc.csv` (21행) · 여정 단계는 `journey/stages.md` 1~6단계
- 센 방법: `journey/count_voc.py`를 Python 3.15로 돌렸다 (`python journey/count_voc.py`). 아래 숫자는 모두 이 코드가 찍은 값 그대로다.

## 먼저 알아 둘 것 · 이 파일은 "고객 리뷰"가 아니다

- **요트 매수인 본인이 쓴 글은 0건이다.** 한국어로 "중고 보트 구입 후기", "중고 요트 샀다가 후회" 등을 찾아봤지만(2026-11-25 웹 검색 2회) 한국어 구매 후기는 나오지 않았다. 영어 기사 요약만 나왔고, 원문을 열지 않아서 넣지 않았다.
- 그래서 `inputs/marine_voc.csv`는 **원문을 이미 확인해 둔 노트의 인용**만 모은 대체 근거 묶음이다. 글쓴이 종류를 칸으로 나눴다: 중개 사이트 문구 4 · 해외 기사·경보 10 · 국내 기사 1 · 다른 팀 질문 6.
- 21개 원문은 모두 원래 파일(`research/2026-11-24-중고요트-거래사이트-문제-사기현황.md`, `research/2026-11-24-디스커버마린-화면녹화-관찰.md`, `journey/feedback-raw.txt`)에서 글자 그대로 찾아지는지 Python으로 맞춰 봤다. 21/21 찾음.
- 이 글들은 고객의 **감정**이 아니라 고객이 겪을 수 있는 **위험을 적은 글**이다. 여정 지도의 감정 칸에 넣지 않는다.

## 단계를 고르는 규칙 (count_voc.py의 RULES와 같음)

원문에 아래 말이 있으면 그 단계로 센다. 대소문자는 보지 않고, 한 글이 여러 단계에 들어갈 수 있다.

| 여정 단계 | 이 말이 있으면 |
|---|---|
| 1 · 살 만한 요트 매물을 찾는다 | 매물 · 가격문의 · 전화문의 · advertisement · listings |
| 2 · 매물과 판매자가 진짜인지 확인한다 | 책임 · possession · impersonates · copy legitimate · stolen vessel · pose as · lured away · toll-free |
| 3 · 배를 직접 보고 상태를 확인한다 | 레이더 · gps · 시승 · 검수 · survey |
| 4 · 가격과 조건을 확인하고 계약한다 | below market price · 계약 · 가격을 |
| 5 · 대금 지급 방법을 확인하고 지급한다 | funds · escrow · wiring · deposit · 송금 · 결제 |
| 6 · 명의를 바꾸고 배를 넘겨받는다 | 명의 · documentation · follow through · 인도 |

- 불편을 말한 글로 보는 말: 책임을 지지 · criminals · scammers · fraud · spoofed · stolen · failed to · 없었다 · 힘들었던 · impersonates · lured
- 뺄 글: 같은 원문이 두 번 이상인 글(한 번만), 광고·협찬을 밝힌 글

## 표

| 여정 단계 | 글 건수 | 그 가운데 불편을 말한 건수 | 그 가운데 별점 1 · 2점 건수 | 불편 인용 셋 (연번과 원문 그대로) |
|---|---|---|---|---|
| 1 · 살 만한 요트 매물을 찾는다 | 4 | 2 | [확인 필요: 별점 없음] | 5 "Criminals are posting online advertisements of items that are not, nor have ever been, within their possession." · 7 "Scammers copy legitimate listings, including photos and specifications, then repost them at a below market price" |
| 2 · 매물과 판매자가 진짜인지 확인한다 | 8 | 7 | [확인 필요: 별점 없음] | 2 "또한 판매자와 구매자간의 직거래에 대하여 당사는 관여하지 않기 때문에 거래에 대해서는 책임을 지지 않습니다." · 6 "the criminal immediately sends an email to the buyer with a fraudulent toll-free number that impersonates the third party." · 11 "a stolen vessel is assigned documentation from a similar legitimate boat." |
| 3 · 배를 직접 보고 상태를 확인한다 | 1 | 1 | [확인 필요: 별점 없음] | 15 "일부 선박은 야간 항해 시 필수 장비인 레이더나 GPS조차 없었다." |
| 4 · 가격과 조건을 확인하고 계약한다 | 1 | 1 | [확인 필요: 별점 없음] | 7 (위 1단계와 같은 글) |
| 5 · 대금 지급 방법을 확인하고 지급한다 | 4 | 4 | [확인 필요: 별점 없음] | 8 "Fraud occurs when funds are sent directly to an individual who lacks authority to sell the vessel or who disappears after receipt." · 9 "Fraudulent escrow companies with convincing websites" · 14 "Fitzgerald took money for deposits on some yachts and then failed to follow through or return the deposit" |
| 6 · 명의를 바꾸고 배를 넘겨받는다 | 2 | 2 | [확인 필요: 별점 없음] | 11 (위 2단계와 같은 글) · 14 (위 5단계와 같은 글) |

- **전체 글 수(분모): 21건** (`inputs/marine_voc.csv` 안에서). 한 글이 여러 단계에 들어가서 단계 합은 21보다 크다.
- **뺀 글: 0건.** 같은 글이나 광고·협찬 표시가 없었다.
- **어느 단계에도 안 들어간 글: 6건** (연번 16~21, 모두 다른 팀 질문). 수요·마케팅·데이터 확보·계류장을 묻는 질문이라 매수인 여정 단계 말이 없다. 틀린 것이 아니라 여정과 다루는 장면이 다르다.
- 건수는 "이 파일 21건 가운데 몇 건"일 뿐이다. 요트 매수인 전체나 국내 시장의 비율이 아니다.
- 별점이 있는 글은 0건이라 강도(별점 1 · 2점)는 모든 단계에서 [확인 필요]다.

## 단어만 보고 센 탓에 사람이 다시 볼 글

- 연번 13 "Don't let yourself be lured away from the platform" → 2단계로 잡혔지만, 원문 노트에 따르면 **판매자**를 노린 사기(독일) 이야기다. 매수인 여정이 아니다. [사람 판단: 2단계 건수에서 빼는 것을 검토]
- 연번 7 → 1 · 2 · 4단계에 모두 잡혔다. "below market price" 때문에 4단계(값 정하기)에도 들어갔다. 실제로는 가짜 매물(1 · 2단계) 이야기에 가깝다.
- 연번 21 → 불편 단어 "힘들었던"이 있어 불편으로 잡혔지만, 요트를 **사는** 이야기가 아니라 **이용(예약)** 이야기다. 그래서 어느 단계에도 들어가지 않았다.

## 칭찬·중립처럼 보이지만 불편일 수 있는 글 (판단은 사람)

| 연번 | 원문 | 사람 판단 |
|---|---|---|
| 1 | "(주)디스커버마린는 통신판매중개자이며, 통신판매의 당사자가 아닙니다. 상품, 상품정보, 거래에 관한 의무와 책임은 판매자에게 있습니다." | 불편 [제안: 매수인이 문제를 따질 곳이 판매자뿐이라는 뜻] |
| 3 | "가격문의" | 불편 [제안: 값을 보려면 먼저 연락해야 함] |
| 4 | "보트 매매 전화문의" | 불편 [제안: 상태·조건 확인이 전화로 시작됨] |

위 세 줄의 '불편'은 Claude가 붙인 제안이다. 팀이 읽고 맞으면 그대로 두고, 아니면 지운다. `count_voc.py`의 `HUMAN_PAIN`에 같은 연번이 들어 있어서, 지우면 거기서도 빼고 다시 돌린다.

## 인용 확인 (사람이 할 일)

- [ ] 표의 인용 하나를 골라 `inputs/marine_voc.csv`에서 Ctrl+F로 앞 5글자를 찾아 본다. (Python 대조는 끝났지만, 수업 기준은 사람이 한 번 직접 보는 것이다.)
