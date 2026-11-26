# count_voc.py · 마린딜러 VOC 세기 (11일차 3교시)
# 실행: python journey/count_voc.py   (저장소 맨 위에서)
# 규칙은 journey/voc.md 맨 위 '단계를 고르는 규칙'과 같다. 규칙을 바꾸면 여기 RULES만 고치고 다시 돌린다.
# 숫자는 '이 파일 안에서 몇 건'일 뿐이다. 고객 전체의 비율이 아니다.

import csv
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "inputs" / "marine_voc.csv"

# 여정 단계 = journey/stages.md 1~6단계
STAGES = [
    "1 · 살 만한 요트 매물을 찾는다",
    "2 · 매물과 판매자가 진짜인지 확인한다",
    "3 · 배를 직접 보고 상태를 확인한다",
    "4 · 가격과 조건을 확인하고 계약한다",
    "5 · 대금 지급 방법을 확인하고 지급한다",
    "6 · 명의를 바꾸고 배를 넘겨받는다",
]

# 단계를 고르는 규칙: 이 말이 원문에 있으면 그 단계 (대소문자 무시, 한 글이 여러 단계에 들어갈 수 있음)
RULES = {
    STAGES[0]: ["매물", "가격문의", "전화문의", "advertisement", "listings"],
    STAGES[1]: ["책임", "possession", "impersonates", "copy legitimate", "stolen vessel",
                "pose as", "lured away", "toll-free"],
    STAGES[2]: ["레이더", "gps", "시승", "검수", "survey"],
    STAGES[3]: ["below market price", "계약", "가격을"],
    STAGES[4]: ["funds", "escrow", "wiring", "deposit", "송금", "결제"],
    STAGES[5]: ["명의", "documentation", "follow through", "인도"],
}

# 불편을 말한 글로 보는 말 (단어만 본다. 문맥은 사람이 읽는다)
PAIN_WORDS = ["책임을 지지", "criminals", "scammers", "fraud", "spoofed", "stolen",
              "failed to", "없었다", "힘들었던", "impersonates", "lured"]

# 불편 후보 묶음 (4교시). 연번은 사람이 원문을 읽고 묶었다. 건수는 아래 코드가 센다.
CANDIDATES = {
    "A 거래에 책임지는 사람이 없대요": ["1", "2"],
    "B 값도 안 적혀 있고 전화부터 해야 해요": ["3", "4"],
    "C 사진 베낀 가짜 매물일까 봐 걱정돼요": ["5", "7"],
    "D 판 사람이 진짜 주인인지, 서류가 진짜인지 모르겠어요": ["6", "11", "12"],
    "E 돈 보냈는데 사라지면 어쩌죠": ["8", "9", "10", "14"],
    "F 배 장비·상태를 믿을 수 없어요": ["15"],
}
# 불편 단어는 없지만 사람이 읽고 '불편'으로 정한 글 (voc.md '사람이 판단한 글' 참고)
HUMAN_PAIN = {"1", "3", "4"}

# 제외: 같은 원문이 두 번 이상이면 한 번만, '광고' '협찬'을 밝힌 글은 뺌
AD_WORDS = ["광고", "협찬", "sponsored"]


def main():
    with SRC.open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    total_raw = len(rows)

    seen, kept, dropped = set(), [], []
    for r in rows:
        text = r["원문"].strip()
        if text in seen:
            dropped.append((r["연번"], "같은 글 중복"))
            continue
        if any(w in text for w in AD_WORDS):
            dropped.append((r["연번"], "광고·협찬 표시"))
            continue
        seen.add(text)
        kept.append(r)

    stage_rows = defaultdict(list)
    unclassified = []
    for r in kept:
        low = r["원문"].lower()
        hit = [s for s in STAGES if any(k.lower() in low for k in RULES[s])]
        r["_pain"] = any(w in low for w in PAIN_WORDS)
        r["_stages"] = hit
        for s in hit:
            stage_rows[s].append(r)
        if not hit:
            unclassified.append(r)

    by_kind = Counter(r["글쓴이종류"] for r in kept)
    buyer_own = by_kind.get("요트 매수인 본인", 0)

    print(f"원본 행 수: {total_raw}")
    print(f"뺀 행: {len(dropped)} {dropped}")
    print(f"분모(뺀 뒤): {len(kept)}")
    print(f"글쓴이 종류: {dict(by_kind)}")
    print(f"요트 매수인 본인이 쓴 글: {buyer_own}")
    print()
    print("| 여정 단계 | 글 건수 | 불편을 말한 건수 | 별점 1·2점 | 글쓴이 종류 | 불편 인용(연번) |")
    for s in STAGES:
        rs = stage_rows[s]
        pain = [r for r in rs if r["_pain"]]
        stars = [r for r in rs if r["별점"].strip()]
        star_cell = "[확인 필요: 별점 없음]" if not stars else str(
            sum(1 for r in stars if r["별점"].strip() in ("1", "2")))
        kinds = dict(Counter(r["글쓴이종류"] for r in rs))
        quotes = ", ".join(r["연번"] for r in pain[:3]) or "-"
        print(f"| {s} | {len(rs)} | {len(pain)} | {star_cell} | {kinds} | {quotes} |")
    print()
    print(f"어느 단계에도 안 들어간 글: {len(unclassified)} -> 연번 {[r['연번'] for r in unclassified]}")
    print("불편 단어가 없지만 사람이 읽어 볼 글(불편 단어 없음 + 단계 있음):",
          [r["연번"] for r in kept if r["_stages"] and not r["_pain"]])
    print()
    print("| 후보 | 연번 | 빈도(건 / 분모) | 강도 | 글쓴이 종류 |")
    by_id = {r["연번"]: r for r in kept}
    for name, ids in CANDIDATES.items():
        rs = [by_id[i] for i in ids if i in by_id and by_id[i]["_pain"] or i in by_id and i in HUMAN_PAIN]
        kinds = dict(Counter(r["글쓴이종류"] for r in rs))
        print(f"| {name} | {', '.join(r['연번'] for r in rs)} | {len(rs)} / {len(kept)} | [확인 필요: 별점 없음] | {kinds} |")
    print()
    print("연번별 분류:")
    for r in kept:
        print(f"  {r['연번']:>2} {r['글쓴이종류']} | 단계 {[s.split(' ')[0] for s in r['_stages']]} | 불편 {r['_pain']}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
