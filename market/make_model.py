"""model.xlsx 생성 코드 (회계·재무 검증 반영판).

실행: pip install openpyxl  ->  python make_model.py
실행하면 model.xlsx가 새로 만들어진다. 파일을 연 뒤 노란 칸([가정])을 바꾸면 계산 칸이 재계산된다.
이 스크립트를 다시 실행하면 노란 칸은 아래의 연습용 기본값으로 돌아간다. 모든 계산 칸은 엑셀 수식이다.
모든 값은 [가정 · 연습용 임의값]이다. 조사 근거가 없고 팀 합의 전이다. 실제 수요·시세가 아니다.
"""
from pathlib import Path

from openpyxl import Workbook
from openpyxl.chart import LineChart, Reference
from openpyxl.chart.series import SeriesLabel
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

# 스타일 팔레트 (차분한 네이비/슬레이트 톤 + 입력용 소프트 옐로우 + 강조용 웜 샌드)
NAVY_HEAD = PatternFill("solid", fgColor="1E293B")
SUB_HEAD = PatternFill("solid", fgColor="E2E8F0")
SECTION_FILL = PatternFill("solid", fgColor="F1F5F9")
YELLOW_INPUT = PatternFill("solid", fgColor="FEF3C7")
ACCENT_FILL = PatternFill("solid", fgColor="FFF7ED")

FONT_TITLE = Font(name="Malgun Gothic", bold=True, size=13, color="0F172A")
FONT_NOTE = Font(name="Malgun Gothic", size=9.5, color="475569")
FONT_HEAD = Font(name="Malgun Gothic", bold=True, size=10, color="FFFFFF")
FONT_SUBHEAD = Font(name="Malgun Gothic", bold=True, size=10, color="1E293B")
FONT_BOLD = Font(name="Malgun Gothic", bold=True, size=10, color="0F172A")
FONT_ACCENT = Font(name="Malgun Gothic", bold=True, size=10, color="C2410C")
FONT_REGULAR = Font(name="Malgun Gothic", size=10, color="1E293B")

THIN = Side(style="thin", color="CBD5E1")
MED_TOP = Side(style="medium", color="64748B")
DOUBLE_BOTTOM = Side(style="double", color="1E293B")

BORDER_CELL = Border(top=THIN, left=THIN, bottom=THIN, right=THIN)
BORDER_SUBTOTAL = Border(top=THIN, left=THIN, bottom=MED_TOP, right=THIN)
BORDER_TOTAL = Border(top=THIN, left=THIN, bottom=DOUBLE_BOTTOM, right=THIN)

WON = "#,##0"
PCT = "0.0%"
ONE = "#,##0.0"
TWO = "#,##0.00"

I = "'입력_가정'!"
S2 = "'단위경제성_손익'!"
S4 = "'1년차_월별현금흐름'!"
COLS = ["B", "C", "D"]


def style_header(ws, row, labels, dark=True):
    for i, text in enumerate(labels, start=1):
        c = ws.cell(row=row, column=i, value=text)
        c.font = FONT_HEAD if dark else FONT_SUBHEAD
        c.fill = NAVY_HEAD if dark else SUB_HEAD
        c.border = BORDER_CELL
        c.alignment = Alignment(
            horizontal="center" if i > 1 else "left",
            vertical="center",
            wrap_text=True,
        )
    ws.row_dimensions[row].height = 24


def set_widths(ws, values):
    for idx, w in enumerate(values, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = w


wb = Workbook()

# ── 시트 1 · 입력_가정 ───────────────────────────────────────────
s1 = wb.active
s1.title = "입력_가정"
s1.views.sheetView[0].showGridLines = True
s1["A1"] = "입력_가정 · 노란 칸만 바꾸세요 (보수 · 기준 · 낙관 3열)"
s1["A1"].font = FONT_TITLE
s1["A2"] = "모든 값은 [가정 · 연습용 임의값]입니다. 조사 근거가 없고 팀 합의 전이며, 실제 수요·시세가 아닙니다. 단위: 원·월 기준."
s1["A2"].font = FONT_NOTE
style_header(s1, 3, ["항목", "보수", "기준", "낙관", "단위", "구분", "출처 또는 가정 까닭"])

WHY = "연습용 임의값. 근거 없음"
INPUTS = [
    ("월 방문자 수 (도달)", [500, 1000, 2000], "명/월", WON, "정상상태 커뮤니티 월 방문자. 분모: 월 전체 방문자"),
    ("문의율", [0.02, 0.03, 0.05], "%", PCT, "방문자 중 매물·딜러 문의를 남기는 비율. 분모: 월 방문자"),
    ("문의 1건 처리비 (트래픽 변동)", [1000, 1000, 1000], "원/건", WON, "운영자가 문의를 검수·연결하는 건당 변동비. 분모: 문의 1건"),
    ("접촉 업체 수 (목표 기간 합계)", [20, 30, 40], "곳", WON, "광고를 제안하는 딜러·업체 수. 월 신규가 아니라 광고 유지 개월 수 동안 접촉하는 전체 모수"),
    ("업체 전환율", [0.05, 0.10, 0.15], "%", PCT, "접촉 업체 중 유료 광고 계약 비율. 분모: 접촉 업체 수"),
    ("업체당 월 광고 단가 (객단가)", [100000, 150000, 200000], "원/곳·월", WON, "업체 1곳이 매달 내는 광고비. 우리 매출만 계상(요트 거래액 제외)"),
    ("CAC (업체 1곳 확보비)", [50000, 50000, 50000], "원/곳", WON, "업체 1곳을 계약시키는 영업·홍보비 (계약 시점 일시 지출)"),
    ("업체당 월 운영비 (직접 변동)", [10000, 10000, 10000], "원/곳·월", WON, "계약 업체 1곳당 매월 발생하는 페이지·리드 관리비"),
    ("월 고정비 (인프라·툴)", [300000, 300000, 300000], "원/월", WON, "서버·AI 툴·도메인 등 인프라 고정비 합계"),
    ("광고 유지 개월 수", [12, 12, 12], "개월", WON, "업체 1곳의 평균 계약 유지 기간. CAC를 이 기간으로 나눠 월 환산(발생주의)"),
    ("월 운영·영업 인건비 (선택 가정)", [0, 0, 0], "원/월", WON, "창업자/운영자 인건비. 현재 0원(미반영) 가정이나 실제 사업성 검증 시 기회비용 입력"),
]

for i, (name, vals, unit, fmt, why) in enumerate(INPUTS):
    row = 4 + i
    s1.row_dimensions[row].height = 21
    c_name = s1.cell(row=row, column=1, value=name)
    c_name.font = FONT_REGULAR
    for j, v in enumerate(vals):
        c = s1.cell(row=row, column=2 + j, value=v)
        c.fill = YELLOW_INPUT
        c.font = FONT_BOLD
        c.number_format = fmt
        c.alignment = Alignment(horizontal="right", vertical="center")
    c_u = s1.cell(row=row, column=5, value=unit)
    c_u.font = FONT_REGULAR
    c_u.alignment = Alignment(horizontal="center", vertical="center")
    c_g = s1.cell(row=row, column=6, value="[가정]")
    c_g.font = FONT_NOTE
    c_g.alignment = Alignment(horizontal="center", vertical="center")
    c_w = s1.cell(row=row, column=7, value=f"{why} · {WHY}")
    c_w.font = FONT_NOTE
    for col in range(1, 8):
        s1.cell(row=row, column=col).border = BORDER_CELL

set_widths(s1, [31, 13, 13, 13, 11, 8, 84])
s1.freeze_panes = "B4"

# ── 시트 2 · 단위경제성_손익 (정상상태 월 기준 · 다단계 공헌이익) ──────
s2 = wb.create_sheet("단위경제성_손익")
s2.views.sheetView[0].showGridLines = True
s2["A1"] = "단위경제성_손익 · 정상상태(Steady-State) 월 기준 · 전부 수식"
s2["A1"].font = FONT_TITLE
s2["A2"] = "원가동인(Cost Driver) 분리: 광고주 직접 변동비(CM1)와 트래픽 연동비(CM2)를 구분하여 BEP 산식의 정합성을 확보했습니다."
s2["A2"].font = FONT_NOTE
style_header(s2, 3, ["항목", "보수", "기준", "낙관", "단위", "계산 방법 및 회계 기준"])

ROWS2 = [
    ("월 방문자 수", lambda c: f"={I}{c}4", "명/월", WON, "시트 1 입력", "normal"),
    ("월 문의 수", lambda c: f"={c}4*{I}{c}5", "건/월", WON, "월 방문자 × 문의율", "normal"),
    ("광고 중인 업체 수 (정상상태)", lambda c: f"={I}{c}7*{I}{c}8", "곳", ONE, "접촉 업체 × 전환율 (목표 안착 시 유지 수)", "normal"),
    ("월 신규 업체 수 (유지용)", lambda c: f'=IFERROR(IF({I}{c}13>0,{c}6/{I}{c}13,"입력 확인"),"입력 확인")', "곳/월", TWO, "광고 중인 업체 수 ÷ 유지 개월 수 (이탈 보충분)", "normal"),
    ("월 매출", lambda c: f"={c}6*{I}{c}9", "원/월", WON, "광고 중인 업체 수 × 업체당 월 광고 단가", "subtotal"),
    ("업체 운영비 (직접 변동비)", lambda c: f"={c}6*{I}{c}11", "원/월", WON, "광고 중인 업체 수 × 업체당 월 운영비", "normal"),
    ("월 환산 CAC (직접 변동비)", lambda c: f'=IF(ISNUMBER({c}7),{c}7*{I}{c}10,"입력 확인")', "원/월", WON, "월 신규 업체 수 × CAC (유지 개월 수 안분)", "normal"),
    ("광고주 직접 변동비 소계", lambda c: f'=IF(ISNUMBER({c}10),SUM({c}9:{c}10),"입력 확인")', "원/월", WON, "업체 운영비 + 월 환산 CAC (광고주 수 비례 원가)", "subtotal"),
    ("1차 공헌이익 (CM1 · 광고주 기준)", lambda c: f'=IF(ISNUMBER({c}11),{c}8-{c}11,"입력 확인")', "원/월", WON, "월 매출 − 광고주 직접 변동비 소계", "accent"),
    ("문의 처리비 (트래픽 연동비)", lambda c: f"={c}5*{I}{c}6", "원/월", WON, "월 문의 수 × 건당 처리비 (트래픽 비례 원가)", "normal"),
    ("2차 공헌이익 (CM2 · 플랫폼 기준)", lambda c: f'=IF(ISNUMBER({c}12),{c}12-{c}13,"입력 확인")', "원/월", WON, "1차 공헌이익(CM1) − 문의 처리비", "subtotal"),
    ("월 고정비 (인프라·툴)", lambda c: f"={I}{c}12", "원/월", WON, "시트 1 입력 (서버·AI 툴 등)", "normal"),
    ("월 운영·영업 인건비", lambda c: f"={I}{c}14", "원/월", WON, "시트 1 입력 (기본 0원, 선택 가정)", "normal"),
    ("월 영업순손익 (발생주의)", lambda c: f'=IF(ISNUMBER({c}14),{c}14-{c}15-{c}16,"입력 확인")', "원/월", WON, "2차 공헌이익(CM2) − 고정비 − 인건비", "total"),
    ("흑자 여부", lambda c: f'=IF(ISNUMBER({c}17),IF({c}17>=0,"흑자","적자"),"입력 확인")', "", "@", "월 영업순손익 ≥ 0", "accent"),
    ("업체 1곳당 월 공헌이익 (Unit CM1)", lambda c: f'=IFERROR(IF({I}{c}13>0,{I}{c}9-{I}{c}11-{I}{c}10/{I}{c}13,"입력 확인"),"입력 확인")', "원/곳·월", WON, "광고 단가 − 업체 운영비 − (CAC ÷ 유지 개월 수)", "normal"),
    ("BEP 광고 중인 업체 수", lambda c: f'=IF(ISNUMBER({c}19),IFERROR(IF({c}19>0,({c}13+{c}15+{c}16)/{c}19,"달성 불가"),"달성 불가"),"입력 확인")', "곳", TWO, "(문의 처리비 + 고정비 + 인건비) ÷ 업체당 월 공헌이익", "accent"),
    ("BEP 접촉 업체 수", lambda c: f'=IF(ISNUMBER({c}20),IFERROR({c}20/{I}{c}8,"달성 불가"),{c}20)', "곳", ONE, "BEP 광고 중인 업체 수 ÷ 업체 전환율", "normal"),
    ("업체당 월 배분 문의 수 (리드)", lambda c: f"=IFERROR({c}5/{c}6,0)", "건/곳·월", ONE, "월 문의 수 ÷ 광고 중인 업체 수 (양면시장 KPI)", "normal"),
    ("광고주 유효 리드당 단가 (CPL)", lambda c: f"=IFERROR({I}{c}9/{c}22,0)", "원/건", WON, "업체당 월 광고 단가 ÷ 업체당 월 배분 문의 수", "normal"),
]

for i, (name, fn, unit, fmt, how, stype) in enumerate(ROWS2):
    row = 4 + i
    s2.row_dimensions[row].height = 20
    c_name = s2.cell(row=row, column=1, value=name)
    c_u = s2.cell(row=row, column=5, value=unit)
    c_h = s2.cell(row=row, column=6, value=how)

    row_fill = None
    row_font = FONT_REGULAR
    row_border = BORDER_CELL
    if stype == "subtotal":
        row_fill = SECTION_FILL
        row_font = FONT_BOLD
        row_border = BORDER_SUBTOTAL
    elif stype == "total":
        row_fill = ACCENT_FILL
        row_font = FONT_BOLD
        row_border = BORDER_TOTAL
    elif stype == "accent":
        row_fill = ACCENT_FILL
        row_font = FONT_ACCENT

    c_name.font = row_font
    c_u.font = FONT_REGULAR
    c_u.alignment = Alignment(horizontal="center", vertical="center")
    c_h.font = FONT_NOTE

    for j, col in enumerate(COLS):
        c = s2.cell(row=row, column=2 + j, value=fn(col))
        c.number_format = fmt
        c.font = row_font
        c.alignment = Alignment(horizontal="center" if fmt == "@" else "right", vertical="center")

    for col_idx in range(1, 7):
        cell = s2.cell(row=row, column=col_idx)
        if row_fill:
            cell.fill = row_fill
        cell.border = row_border

set_widths(s2, [33, 14, 14, 14, 11, 52])
s2.freeze_panes = "B4"

# ── 시트 3 · 시장규모_SOM (연간 ARR 기준 vs 1년차 실현치 비교) ───────
s3 = wb.create_sheet("시장규모_SOM")
s3.views.sheetView[0].showGridLines = True
s3["A1"] = "시장규모_SOM · 연 기준 · 상향식 곱셈 (수식)"
s3["A1"].font = FONT_TITLE
s3["A2"] = "목표 업체 수 안착 시 연간 환산 매출(ARR)과 1년차 월별 순차 입점(Ramp-up) 누적 실현 매출을 구분하여 표시합니다."
s3["A2"].font = FONT_NOTE
style_header(s3, 3, ["항목", "보수", "기준", "낙관", "단위", "구분 · 계산"])

ROWS3 = [
    ("목표 광고 중인 업체 수", lambda c: f"={S2}{c}6", "곳", ONE, "시트 2 연결 (접촉 업체 × 전환율)", "normal"),
    ("업체당 월 광고 단가", lambda c: f"={I}{c}9", "원/곳·월", WON, "시트 1 연결 · [가정]", "normal"),
    ("개월 수", lambda c: "=12", "개월/년", WON, "1년 = 12개월 (월→연 환산)", "normal"),
    ("연간 환산 목표 시장 (SOM · ARR)", lambda c: f'=IF({I}{c}13>0,{c}4*{c}5*{c}6,"입력 확인")', "원/년", WON, "목표 광고 업체 수 × 월 단가 × 12 · 상향식", "total"),
]

for i, (name, fn, unit, fmt, how, stype) in enumerate(ROWS3):
    row = 4 + i
    s3.row_dimensions[row].height = 21
    s3.cell(row=row, column=1, value=name).font = FONT_BOLD if stype == "total" else FONT_REGULAR
    for j, col in enumerate(COLS):
        c = s3.cell(row=row, column=2 + j, value=fn(col))
        c.number_format = fmt
        c.font = FONT_ACCENT if stype == "total" else FONT_REGULAR
        c.alignment = Alignment(horizontal="right", vertical="center")
    c_u = s3.cell(row=row, column=5, value=unit)
    c_u.font = FONT_REGULAR
    c_u.alignment = Alignment(horizontal="center", vertical="center")
    s3.cell(row=row, column=6, value=how).font = FONT_NOTE
    for col_idx in range(1, 7):
        cell = s3.cell(row=row, column=col_idx)
        if stype == "total":
            cell.fill = ACCENT_FILL
            cell.border = BORDER_TOTAL
        else:
            cell.border = BORDER_CELL

s3["A9"] = "1년차 순차 입점(Ramp-up) 기준 실현 수치 비교 (시트 4 연동)"
s3["A9"].font = FONT_SUBHEAD
style_header(s3, 10, ["항목", "보수", "기준", "낙관", "단위", "회계·현금흐름 의미"], dark=False)

RAMP_ROWS = [
    ("1년차 누적 실현 매출", ["N6", "N15", "N24"], "원/1년", "1~12개월 순차 입점 가정 시 실제 인식 매출 (ARR의 54.2%)"),
    ("1년차 누적 영업현금수지", ["N11", "N20", "N29"], "원/1년", "CAC 선지출 및 고정비 12개월 전액 지출 반영 후 누적 현금흐름"),
]
for idx, (label, refs, unit, desc) in enumerate(RAMP_ROWS):
    r = 11 + idx
    s3.row_dimensions[r].height = 20
    s3.cell(row=r, column=1, value=label).font = FONT_BOLD
    for j, ref in enumerate(refs):
        c = s3.cell(row=r, column=2 + j, value=f"={S4}{ref}")
        c.number_format = WON
        c.font = FONT_BOLD
        c.alignment = Alignment(horizontal="right", vertical="center")
    c_u = s3.cell(row=r, column=5, value=unit)
    c_u.font = FONT_REGULAR
    c_u.alignment = Alignment(horizontal="center", vertical="center")
    s3.cell(row=r, column=6, value=desc).font = FONT_NOTE
    for col_idx in range(1, 7):
        s3.cell(row=r, column=col_idx).border = BORDER_CELL

s3["A14"] = "TAM · SAM (공식 통계 분모 · B2B 광고주 기준)"
s3["A14"].font = FONT_SUBHEAD
s3["A15"] = "TAM 분모: [확인 필요: 부산에서 광고 상품을 집행할 수 있는 요트·보트 딜러·정비·계류/보관 업체 수, 1차 출처 URL·연도·단위]"
s3["A16"] = "SAM 분모: [확인 필요: 위 업체 중 우리 커뮤니티의 광고 상품이 적합하고 실제 영업 접촉이 가능한 업체 수]"
s3["A17"] = "TAM·SAM은 공식 업체 수 근거가 없어 비워 두었습니다. SOM은 [가정]에 따른 목표 매출입니다."
for r in range(15, 18):
    s3[f"A{r}"].font = FONT_NOTE

set_widths(s3, [32, 16, 16, 16, 11, 52])
s3.freeze_panes = "B4"

# ── 시트 4 · 1년차_월별현금흐름 (Ramp-up & Cash Flow Schedule) ──────────
s4 = wb.create_sheet("1년차_월별현금흐름")
s4.views.sheetView[0].showGridLines = True
s4["A1"] = "1년차_월별현금흐름 · 순차 입점(Ramp-up) 및 CAC 선지출 기준 (M1~M12)"
s4["A1"].font = FONT_TITLE
s4["A2"] = "가정: 12개월 동안 매월 균등하게 신규 계약 및 트래픽이 성장(m/12)하며, CAC는 계약 월에 전액 현금 지출됩니다."
s4["A2"].font = FONT_NOTE

months_hdr = ["시나리오 / 항목"] + [f"M{m}" for m in range(1, 13)] + ["1년 합계 (업체 수 행은 평균)"]
style_header(s4, 3, months_hdr)

SCENARIO_META = [
    ("보수 시나리오", "B", 4),
    ("기준 시나리오", "C", 13),
    ("낙관 시나리오", "D", 22),
]

for sc_title, col_let, start_row in SCENARIO_META:
    s4.row_dimensions[start_row].height = 20
    c_sec = s4.cell(row=start_row, column=1, value=f"▶ {sc_title}")
    c_sec.font = FONT_SUBHEAD
    for c_idx in range(1, 15):
        cell = s4.cell(row=start_row, column=c_idx)
        cell.fill = SUB_HEAD
        cell.border = BORDER_CELL

    r_active = start_row + 1   # 가동 광고 업체 수 (곳)
    r_rev = start_row + 2      # 월 매출 (원)
    r_var = start_row + 3      # 월 운영·문의 변동비 (원)
    r_cac = start_row + 4      # 월 신규 CAC 현금지출 (원)
    r_fix = start_row + 5      # 월 고정비·인건비 지출 (원)
    r_cf = start_row + 6       # 월 영업현금흐름 (원)
    r_cum = start_row + 7      # 누적 현금수지 (원)

    labels_meta = [
        (r_active, "가동 광고 업체 수 (곳)", ONE, False),
        (r_rev, "월 매출 (현금유입)", WON, False),
        (r_var, "업체운영·문의처리비", WON, False),
        (r_cac, "신규 CAC 지출 (일시불)", WON, False),
        (r_fix, "고정비·인건비 지출", WON, False),
        (r_cf, "월 영업현금흐름", WON, True),
        (r_cum, "누적 현금수지", WON, True),
    ]

    for r_idx, lbl, fmt, is_bold in labels_meta:
        s4.row_dimensions[r_idx].height = 19
        c_l = s4.cell(row=r_idx, column=1, value=lbl)
        c_l.font = FONT_BOLD if is_bold else FONT_REGULAR
        c_l.border = BORDER_SUBTOTAL if r_idx == r_cf else (BORDER_TOTAL if r_idx == r_cum else BORDER_CELL)
        if r_idx == r_cum:
            c_l.fill = ACCENT_FILL

        for m in range(1, 13):
            c_idx = 1 + m
            m_col = get_column_letter(c_idx)
            prev_col = get_column_letter(c_idx - 1)
            if r_idx == r_active:
                formula = f"={S2}{col_let}6*({m}/12)"
            elif r_idx == r_rev:
                formula = f"={m_col}{r_active}*{I}{col_let}9"
            elif r_idx == r_var:
                formula = f"=({m_col}{r_active}*{I}{col_let}11)+({S2}{col_let}13*({m}/12))"
            elif r_idx == r_cac:
                formula = f"=({S2}{col_let}6/12)*{I}{col_let}10"
            elif r_idx == r_fix:
                formula = f"={I}{col_let}12+{I}{col_let}14"
            elif r_idx == r_cf:
                formula = f"={m_col}{r_rev}-{m_col}{r_var}-{m_col}{r_cac}-{m_col}{r_fix}"
            elif r_idx == r_cum:
                formula = f"={m_col}{r_cf}" if m == 1 else f"={prev_col}{r_cum}+{m_col}{r_cf}"

            cell = s4.cell(row=r_idx, column=c_idx, value=formula)
            cell.number_format = fmt
            cell.font = FONT_ACCENT if r_idx == r_cum else (FONT_BOLD if is_bold else FONT_REGULAR)
            cell.alignment = Alignment(horizontal="right", vertical="center")
            cell.border = BORDER_SUBTOTAL if r_idx == r_cf else (BORDER_TOTAL if r_idx == r_cum else BORDER_CELL)
            if r_idx == r_cum:
                cell.fill = ACCENT_FILL

        c_tot = s4.cell(row=r_idx, column=14)
        if r_idx == r_active:
            c_tot.value = f"=AVERAGE(B{r_idx}:M{r_idx})"
        elif r_idx == r_cum:
            c_tot.value = f"=M{r_idx}"
        else:
            c_tot.value = f"=SUM(B{r_idx}:M{r_idx})"
        c_tot.number_format = fmt
        c_tot.font = FONT_ACCENT if r_idx == r_cum else FONT_BOLD
        c_tot.alignment = Alignment(horizontal="right", vertical="center")
        c_tot.border = BORDER_SUBTOTAL if r_idx == r_cf else (BORDER_TOTAL if r_idx == r_cum else BORDER_CELL)
        c_tot.fill = ACCENT_FILL if r_idx == r_cum else SECTION_FILL

# 누적 현금수지 추이 차트 추가
chart = LineChart()
chart.title = "1년차 시나리오별 누적 현금수지 추이 (M1~M12, 단위: 원)"
chart.style = 10
chart.y_axis.title = "누적 현금수지 (원)"
chart.x_axis.title = "경과 월"
chart.width = 22
chart.height = 10

cats = Reference(s4, min_col=2, max_col=13, min_row=3)
series_rows = [(11, "보수 (1곳 목표)"), (20, "기준 (3곳 목표)"), (29, "낙관 (6곳 목표)")]
colors = ["64748B", "EA580C", "0F766E"]
for (r_num, title_str), hex_col in zip(series_rows, colors):
    vals_ref = Reference(s4, min_col=2, max_col=13, min_row=r_num)
    chart.add_data(vals_ref, from_rows=True)
    s = chart.series[-1]
    s.tx = SeriesLabel(v=title_str)
    s.graphicalProperties.line.solidFill = hex_col
    s.graphicalProperties.line.width = 24000

chart.set_categories(cats)
s4.add_chart(chart, "A32")

set_widths(s4, [25] + [11.5] * 12 + [14])
s4.freeze_panes = "B4"

out = Path(__file__).with_name("model.xlsx")
wb.save(out)
print(f"{out.name} 생성 완료")
