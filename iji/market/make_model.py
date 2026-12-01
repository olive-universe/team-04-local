"""model.xlsx 만들기 (요트·보트 입문자 플랫폼 · 광고 모델 시뮬레이션)

- 바탕: iji/market/market-size.md, spec/spec.md, iji/bm/canvas-merged.md 5칸(수익원 = 광고)
- 규칙: 계산 칸은 모두 엑셀 수식. [가정] 입력 칸은 노란 배경이고 값은 비워 둔다(사람이 입력).
- 실행: python make_model.py  → 같은 폴더에 model.xlsx 생성 후 수식 검증 결과를 출력
"""
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

HERE = Path(__file__).resolve().parent
OUT = HERE / "model.xlsx"

YELLOW = PatternFill("solid", fgColor="FFF2CC")   # [가정] 입력 칸
BLUE = PatternFill("solid", fgColor="DDEBF7")     # 공식 출처 칸
GREY = PatternFill("solid", fgColor="EDEDED")     # 머리줄
BOLD = Font(bold=True)
THIN = Side(style="thin", color="BFBFBF")
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical="top")
SC = ["B", "C", "D"]                       # 보수 · 기준 · 낙관
HEAD = ["항목", "보수", "기준", "낙관", "단위", "구분", "출처 또는 가정 까닭"]
IN = "입력_가정"
NEED = '"입력 필요"'

FMT = {"명": "#,##0", "%": "0.0%", "원": "#,##0", "회": "#,##0.0"}


def fmt_for(unit):
    for k, v in FMT.items():
        if unit.startswith(k):
            return v
    return "General"


def header(ws, widths=(34, 14, 14, 14, 14, 12, 70)):
    for i, (h, w) in enumerate(zip(HEAD, widths), start=1):
        c = ws.cell(row=1, column=i, value=h)
        c.font, c.fill, c.border = BOLD, GREY, BOX
        ws.column_dimensions[c.column_letter].width = w
    ws.freeze_panes = "B2"


def row(ws, r, name, values, unit, kind, why, fill=None, bold=False):
    """values: 길이 3 리스트(보수·기준·낙관). None = 비워 둔 입력 칸."""
    ws.cell(row=r, column=1, value=name).font = Font(bold=bold)
    for col, v in zip(SC, values):
        c = ws[f"{col}{r}"]
        c.value = v
        c.number_format = fmt_for(unit)
        c.border = BOX
        if fill:
            c.fill = fill
        if bold:
            c.font = BOLD
    for i, v in enumerate([unit, kind, why], start=5):
        c = ws.cell(row=r, column=i, value=v)
        c.alignment = WRAP
    ws.cell(row=r, column=1).alignment = WRAP


def note(ws, r, text):
    c = ws.cell(row=r, column=1, value=text)
    c.font = Font(italic=True, color="595959")


wb = Workbook()

# ── 시트 1 · 입력_가정 ─────────────────────────────────────────────
s1 = wb.active
s1.title = IN
header(s1)
A = "[가정: 사람이 입력]"
inputs = [
    # 행, 항목, 단위, 까닭
    (2, "월 도달 수 (인스타·검색으로 사이트 안내를 본 사람)", "명/월",
     "채널 숫자 아직 없음. 채우는 길: 인스타 프로필 링크 클릭 수 (iji/bm/canvas-merged.md 3칸 '채널')"),
    (3, "전환율 CVR (도달 중 사이트를 실제로 쓰는 사람 비율)", "%",
     "분모 = 2행 월 도달 수. 공식 숫자 없음. 첫 달 실제 방문 ÷ 도달로 채운다"),
    (4, "이용자 1명 월 이용 횟수", "회/월/명",
     "설계서 흐름(가이드 → 매물 점검 → 게시판)상 여러 번 온다고 봄(가설). 숫자 근거 없음"),
    (5, "객단가 AOV = 방문 1회가 만드는 광고 매출 (검산용)", "원/회",
     "매출은 10행 광고 단가로 계산하고, 이 칸은 '방문 기준 매출' 검산에만 쓴다. 광고 단가는 캔버스에도 [확인 필요] (canvas-merged.md 37줄)"),
    (6, "변동비 = 활동 이용자 1명당 월 비용 (서버·AI 사용료)", "원/명/월",
     "캔버스 9칸 비용 구조에 서버·AI 구독료가 있으나 금액은 [확인 필요]"),
    (7, "고객획득비용 CAC = 신규 이용자 1명 데려오는 광고·홍보비", "원/명",
     "SNS 광고 집행 전이라 숫자 없음"),
    (8, "월 고정비 (인건비·서버 기본료·법률 검토)", "원/월",
     "캔버스 9칸: 인건비가 가장 클 것(가설). 금액은 [확인 필요]"),
    (9, "광고주 수 (계류장·정비·보관 업체, 면허 교육장)", "곳/월",
     "캔버스 5칸 수익원의 광고주. 지금 맺은 곳 없음. 채우는 길: 부산 업체 수를 먼저 세고 연락해 본 곳 중 실제 광고한 곳"),
    (10, "업체당 월 광고 단가", "원/곳/월",
     "캔버스에 '[확인 필요: 얼마쯤]' (canvas-merged.md 37줄). 채우는 길: 비슷한 취미 커뮤니티 배너 단가 조사"),
    (11, "문의율 (방문 중 광고주에게 문의하는 비율)", "%",
     "분모 = 단위경제성_손익 4행 월 방문 횟수. 숫자 근거 없음. 광고주가 '문의가 몇 건 왔나'로 광고 효과를 본다는 것은 가설"),
    (12, "이용자 1명 활동 개월 수", "개월",
     "한 사람이 몇 달 동안 사이트를 쓰는지. 두 시트(손익·시장규모)가 이 칸을 함께 쓴다. 숫자 근거 없음"),
]
for r, name, unit, why in inputs:
    row(s1, r, name, [None, None, None], unit, A, why, fill=YELLOW)
note(s1, 14, "노란 칸 = 사람이 바꾸는 입력값([가정]). 비워 두면 다른 시트에 '입력 필요'가 뜬다. 출처 없는 숫자는 일부러 채우지 않았다.")
note(s1, 15, "보수 ≤ 기준 ≤ 낙관 순서로 채운다(비용 칸은 보수가 가장 크게). 공식 출처 숫자(파란 칸)는 시트 '시장규모_SOM'에 있다.")
note(s1, 16, "확인한 날짜: 2026-12-01 · 바탕 파일: iji/market/market-size.md, spec/spec.md, iji/bm/canvas-merged.md · 고친 까닭: iji/market/verify.md")


def ref(r, col):
    return f"{IN}!{col}{r}"


N_IN = 11  # 입력 칸 수 (2~12행)


def full(c):
    return f"COUNT({IN}!{c}2:{c}12)<{N_IN}"


# ── 시트 2 · 단위경제성_손익 ────────────────────────────────────────
s2 = wb.create_sheet("단위경제성_손익")
header(s2)
calc = "계산"
lines = [
    (2, "월 신규 이용자", "명/월", "월 도달 수 × 전환율",
     lambda c: f"={ref(2,c)}*{ref(3,c)}"),
    (3, "월 활동 이용자", "명/월", "신규 이용자 × 1명 활동 개월 수 (매달 같은 수가 들어온다고 볼 때의 안정 상태)",
     lambda c: f"={c}2*{ref(12,c)}"),
    (4, "월 방문 횟수", "회/월", "활동 이용자 × 1명 월 이용 횟수",
     lambda c: f"={c}3*{ref(4,c)}"),
    (5, "월 문의 수", "건/월", "월 방문 횟수 × 문의율",
     lambda c: f"={c}4*{ref(11,c)}"),
    (6, "광고주 1곳당 월 문의 수", "건/곳/월", "월 문의 수 ÷ 광고주 수 (광고주 0이면 '입력 필요')",
     lambda c: f"=IFERROR({c}5/{ref(9,c)},{NEED})"),
    (7, "문의 1건당 광고비", "원/건", "업체당 월 광고 단가 ÷ 광고주 1곳당 월 문의 수",
     lambda c: f"=IFERROR({ref(10,c)}/{c}6,{NEED})"),
    (8, "월 매출 (광고)", "원/월", "광고주 수 × 업체당 월 광고 단가",
     lambda c: f"={ref(9,c)}*{ref(10,c)}"),
    (9, "(검산) 방문 기준 매출", "원/월", "월 방문 횟수 × 객단가(방문 1회 광고 매출). 8행과 크게 다르면 가정을 다시 본다",
     lambda c: f"={c}4*{ref(5,c)}"),
    (10, "월 변동비", "원/월", "활동 이용자 × 1명당 변동비",
     lambda c: f"={c}3*{ref(6,c)}"),
    (11, "공헌이익", "원/월", "월 매출 − 월 변동비",
     lambda c: f"={c}8-{c}10"),
    (12, "공헌이익률", "%", "공헌이익 ÷ 월 매출 (매출 0이면 '입력 필요')",
     lambda c: f"=IFERROR({c}11/{c}8,{NEED})"),
    (13, "월 고객획득비 (CAC × 신규 이용자)", "원/월", "신규 이용자 × CAC",
     lambda c: f"={c}2*{ref(7,c)}"),
    (14, "월 고정비", "원/월", "입력_가정 8행 그대로",
     lambda c: f"={ref(8,c)}"),
    (15, "월 순손익", "원/월", "공헌이익 − 고객획득비 − 고정비",
     lambda c: f"={c}11-{c}13-{c}14"),
    (16, "흑자 / 적자", "판정", "월 순손익이 0 이상이면 흑자, 0보다 작으면 적자. 입력이 비면 '입력 필요'",
     lambda c: f'=IF({full(c)},{NEED},IF({c}15>=0,"흑자","적자"))'),
    (17, "손익분기점(BEP) 광고주 수", "곳/월",
     "(변동비 + 고객획득비 + 고정비) ÷ 업체당 월 광고 단가, 올림. 이용자 수는 지금 입력 그대로 둘 때",
     lambda c: f"=IF({full(c)},{NEED},IFERROR(ROUNDUP(({c}10+{c}13+{c}14)/{ref(10,c)},0),{NEED}))"),
    (18, "BEP 월 매출", "원/월", "BEP 광고주 수 × 업체당 월 광고 단가",
     lambda c: f"=IF(ISNUMBER({c}17),{c}17*{ref(10,c)},{c}17)"),
]
for r, name, unit, why, fx in lines:
    row(s2, r, name, [fx(c) for c in SC], unit, calc, why,
        bold=r in (8, 15, 16, 17))
note(s2, 20, "모든 숫자 칸은 시트 '입력_가정'을 참조하는 수식이다. 값을 직접 쓰지 말 것.")
note(s2, 21, "단순화: 매달 같은 수의 신규 이용자가 들어오고 '활동 개월 수'만큼 머문다고 본다. 감가상각·세금은 넣지 않는다.")

# ── 시트 3 · 시장규모_SOM ─────────────────────────────────────────
s3 = wb.create_sheet("시장규모_SOM")
header(s3)
OFF = "공식 출처"
LIC = ("해양경찰청_수상레저관련 동력 수상레저기구 조종면허 현황_20251231 · "
       "https://www.data.go.kr/data/15053878/fileData.do · 기준 연도 2025 · 단위 명 · "
       "원본 research/data/2026-11-25-해경-조종면허-현황.csv 27행(머리줄=1행). "
       "주의: 페이지 설명은 '2024년 12월 31일 까지'인데 파일에 2025년 행이 있음 [확인 필요]")
row(s3, 2, "T1. 전국 조종면허 새로 딴 사람 (2025)", [13120, "=B2", "=B2"], "명/년", OFF,
    LIC + " · '합계' 칸", fill=BLUE)
row(s3, 3, "A. 부산 조종면허 새로 딴 사람 (2025)", [990, "=B3", "=B3"], "명/년", OFF,
    LIC + " · '부산' 칸. 면허 내준 곳인지 사는 곳인지 [확인 필요]", fill=BLUE)
row(s3, 4, "B. A 중 배를 사려고 알아보는 비율", [None] * 3, "%", A,
    "분모 = 3행 A. 공식 숫자 없음. 채우는 길: 면허 교육장·인터뷰", fill=YELLOW)
row(s3, 5, "C. 배를 알아보는 사람(A×B) 중 첫 1년에 우리 사이트에 오는 비율 (도달률)", [None] * 3, "%", A,
    "분모 = A × B. 채널 숫자 없음", fill=YELLOW)
row(s3, 6, "D. 목표 고객 수", [f"={c}3*{c}4*{c}5" for c in SC], "명/년", calc,
    "A × B × C (상향식)", bold=True)
row(s3, 7, "E. 객단가 (방문 1회 광고 매출)", [f"={ref(5,c)}" for c in SC], "원/회", calc,
    "입력_가정 5행을 그대로 가져옴")
row(s3, 8, "F. 연 이용 횟수", [f"={ref(4,c)}*MIN({ref(12,c)},12)" for c in SC], "회/년/명", calc,
    "월 이용 횟수 × 활동 개월 수(12개월 넘으면 12) · 손익 시트와 같은 '활동 개월 수' 칸을 씀")
row(s3, 9, "TAM (전국 입문자 모두)", [f"={c}2*{c}7*{c}8" for c in SC], "원/년", calc,
    "T1 × E × F · 천장 값", bold=True)
row(s3, 10, "SAM (부산 입문자 모두)", [f"={c}3*{c}7*{c}8" for c in SC], "원/년", calc,
    "A × E × F · 천장 값", bold=True)
row(s3, 11, "SOM (첫 1년 목표)", [f"={c}6*{c}7*{c}8" for c in SC], "원/년", calc,
    "D × E × F · TAM에 %를 곱하지 않고 아래에서부터 쌓음", bold=True)
row(s3, 12, "SOM ÷ SAM (검산)", [f"=IFERROR({c}11/{c}10,{NEED})" for c in SC], "%", calc,
    "분모 = SAM. SAM이 0이면 '입력 필요'")
row(s3, 13, "(검산) 광고주 쪽 연 매출", [f"={ref(9,c)}*{ref(10,c)}*12" for c in SC], "원/년", calc,
    "광고주 수 × 업체당 월 광고 단가 × 12. SOM과 크게 다르면 가정을 다시 본다 (더하지 않음)")
note(s3, 15, "더하지 않은 숫자: 등록 대수(척, 사람 수 아님), 번개장터 매출액(다른 회사), 13행 광고주 쪽 매출(SOM과 같은 돈을 다른 쪽에서 셈). 까닭은 market-size.md 4절.")
note(s3, 16, "파란 칸 = 공식 출처 숫자(바꾸지 말 것) · 노란 칸 = [가정] 입력값 · 나머지 = 수식")

wb.save(OUT)

# ── 검증 ─────────────────────────────────────────────────────────
wb2 = load_workbook(OUT)
formulas, bad_start, div_no_guard, yellow = [], [], [], 0
for ws in wb2.worksheets:
    for r in ws.iter_rows():
        for c in r:
            if c.fill.fgColor.rgb in ("00FFF2CC", "FFFFF2CC"):
                yellow += 1
            if c.data_type == "f" or (isinstance(c.value, str) and c.value.startswith("=")):
                formulas.append(f"{ws.title}!{c.coordinate}")
                if not str(c.value).startswith("="):
                    bad_start.append(f"{ws.title}!{c.coordinate}")
                if "/" in c.value and "IFERROR(" not in c.value:
                    div_no_guard.append(f"{ws.title}!{c.coordinate}")
# 계산 행에 숫자를 직접 쓴 칸이 있는지 (시트 2 전부, 시트 3의 6~12행)
literal = []
for ws, rows in ((wb2["단위경제성_손익"], range(2, 19)), (wb2["시장규모_SOM"], range(6, 14))):
    for r in rows:
        for col in SC:
            v = ws[f"{col}{r}"].value
            if not (isinstance(v, str) and v.startswith("=")):
                literal.append(f"{ws.title}!{col}{r}")
divs = [x for x in formulas if "/" in wb2[x.split("!")[0]][x.split("!")[1]].value]
print(f"1) 수식 칸 {len(formulas)}개 모두 '='로 시작: {'예' if not bad_start else bad_start} · 계산 칸에 숫자를 직접 쓴 곳: {literal or '없음'}")
print(f"2) 나눗셈이 있는 수식 {len(divs)}개 중 IFERROR 없는 칸: {div_no_guard or '없음'}")
print(f"3) 노란 입력 칸 {yellow}개(모두 비움), 파란 공식 출처 칸 6개(13120·990 + 같은 값 참조), 시트: {wb2.sheetnames}")
