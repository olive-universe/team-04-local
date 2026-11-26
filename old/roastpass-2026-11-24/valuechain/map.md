# 밸류체인 지도 v0 (내 첫 지도) · 로스트패스 부산

- 확인한 날짜: 2026-11-24
- 읽은 파일: `valuechain/steps.md`(단계 7개), `valuechain/flows.md`(화살표 F1~F14). 두 파일에 없는 단계·화살표·회사는 넣지 않았다.
- 그림: `valuechain/map.html` (브라우저로 연다)
- 읽는 법: 회색 = 단계 순서 · **파랑 = 데이터** · **초록 = 돈** · **주황 = 물건** · 점선 = 근거 없음 또는 아직 만들지 않음 [확인 필요] · 굵은 테두리 = 우리 팀이 닿는 단계(4·5)

## Mermaid 원문

```mermaid
flowchart TB
    S1["1 해외 산지에서 생두가 나와요"]
    S2["2 부산항에 내려 검역·통관"]
    S3["3 수도권 수입사 창고로 올라가요"]
    S4["4 로스터리가 생두를 조금씩 주문해요"]
    S5["5 생두가 로스터리 문 앞에 와요"]
    S6["6 로스터리가 원두로 볶아요"]
    S7["7 카페·온라인에서 팔아요"]
    EXP["해외 수출사"]
    ME["수도권 수입사"]
    KCS["관세청<br/>수입 통계"]
    US["우리 도구<br/>로스트패스 (아직 없음)"]
    CO["협력사 후보<br/>부산커피협동조합 · 지역 수입사<br/>(제휴 없음)"]
    WHO["누가 낼까?"]
    TEAM["우리 팀"]
    CUST["카페 손님"]

    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> S7
    EXP -->|"F1 생두"| S2
    S2 -->|"F2 생두 (대부분 수도권으로)"| ME
    ME -->|"F3 생두 구입"| S4
    S4 -->|"F4 생두값"| ME
    KCS -.->|"F5 HS 0901.11 수입단가 [확인 필요]"| US
    S4 -.->|"F6 거래명세서 사진 [확인 필요]"| US
    US -.->|"F7 카톡 시세 경보 · 참여 제안 [확인 필요]"| S4
    S4 -.->|"F8 1클릭 참여 [확인 필요]"| US
    US -.->|"F9 묶음 발주서 RFQ [확인 필요]"| CO
    CO -.->|"F10 목요일 순회 하차 [확인 필요]"| S5
    S5 -.->|"F11 생두값 [확인 필요]"| CO
    WHO -.->|"F12 수수료 [확인 필요]"| TEAM
    S7 -.->|"F13 원두·커피 [확인 필요]"| CUST
    CUST -.->|"F14 커피값 [확인 필요]"| S7

    classDef step fill:#ffffff,stroke:#475569,stroke-width:1px,color:#0f172a
    classDef ours fill:#ffffff,stroke:#0f172a,stroke-width:4px,color:#0f172a
    classDef actor fill:#f1f5f9,stroke:#94a3b8,stroke-width:1px,color:#334155
    class S1,S2,S3,S6,S7 step
    class S4,S5 ours
    class EXP,ME,KCS,US,CO,WHO,TEAM,CUST actor

    linkStyle 0,1,2,3,4,5 stroke:#94a3b8,stroke-width:2px
    linkStyle 6,7,8,15,18 stroke:#d97706,stroke-width:2px
    linkStyle 9,16,17,19 stroke:#16a34a,stroke-width:2px
    linkStyle 10,11,12,13,14 stroke:#2563eb,stroke-width:2px
```

## 한눈에 보기

- **지금 길 (실선):** 해외 → 부산항(F1) → 수도권 수입사 창고(F2) → 부산 로스터리가 사 감(F3·F4). 근거: 한은 부산본부 보고서 (`steps.md` 2~4단계)
- **바꾸려는 길 (점선, 아직 없음):** 로스터리 명세서·관세청 단가(F5·F6) → 우리 도구가 경보·익명 합산(F7·F8) → 협력사 후보에 묶음 발주서(F9) → 목요일 순회 하차(F10·F11)
- **비어 있는 곳:** 우리 팀에 돈을 누가 내나(F12), 로스터리가 어디에 파나(F13·F14)

## 우리 팀이 닿는 단계

| 단계 | 우리가 하는 일 | 화살표 |
|---|---|---|
| 4 로스터리가 생두를 조금씩 주문해요 | 명세서 읽기 · 소진 시점 · 시세 경보 · 익명 합산 · 카톡 1클릭 | F5 · F6 · F7 · F8 |
| 5 생두가 로스터리 문 앞에 와요 | 파레트 묶음 계산 · 협력사용 발주서 (실제 배송은 협력사) | F9 · F10 · F11 |
