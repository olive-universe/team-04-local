"""model.xlsx 생성 코드.

실행: pip install openpyxl  ->  python make_model.py
실행하면 model.xlsx가 새로 만들어진다. 파일을 연 뒤 노란 칸([가정])을 바꾸면 계산 칸이 재계산된다.
이 스크립트를 다시 실행하면 노란 칸은 아래의 연습용 기본값으로 돌아간다. 모든 계산 칸은 엑셀 수식이다.
모든 값은 [가정 · 연습용 임의값]이다. 조사 근거가 없고 팀 합의 전이다. 실제 수요·시세가 아니다.
"""
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

YELLOW = PatternFill("solid", fgColor="FFF2A8")
HEAD = PatternFill("solid", fgColor="E3E8EE")
THIN = Side(style="thin", color="B8C0CA")
BORDER = Border(top=THIN, left=THIN, bottom=THIN, right=THIN)
WON = "#,##0"
PCT = "0.0%"
ONE = "#,##0.0"

I = "'입력_가정'!"
S2 = "'단위경제성_손익'!"
COLS = ["B", "C", "D"]


def header(ws, row, labels):
    for i, text in enumerate(labels, start=1):
        c = ws.cell(row=row, column=i, value=text)
        c.font = Font(bold=True)
        c.fill = HEAD
        c.border = BORDER
        c.alignment = Alignment(vertical="center", wrap_text=True)


def widths(ws, values):
    for letter, w in zip("ABCDEFG", values):
        ws.column_dimensions[letter].width = w


wb = Workbook()

# ── 시트 1 · 입력_가정 ───────────────────────────────────────────
s1 = wb.active
s1.title = "입력_가정"
s1["A1"] = "입력_가정 · 노란 칸만 바꾸세요 (보수·기준·낙관 3열)"
s1["A1"].font = Font(bold=True, size=13)
s1["A2"] = "모든 값은 [가정 · 연습용 임의값]입니다. 조사 근거가 없고 팀 합의 전이며, 실제 수요·시세가 아닙니다. 단위는 원·월 기준."
header(s1, 3, ["항목", "보수", "기준", "낙관", "단위", "구분", "출처 또는 가정 까닭"])

WHY = "연습용 임의값. 근거 없음"
INPUTS = [
    ("월 방문자 수 (도달)", [500, 1000, 2000], "명/월", WON, "커뮤니티 월 방문자. 분모: 월 전체 방문자"),
    ("문의율", [0.02, 0.03, 0.05], "%", PCT, "방문자 중 매물·딜러 문의를 남기는 비율. 분모: 월 방문자"),
    ("문의 1건 처리비 (변동)", [1000, 1000, 1000], "원/건", WON, "운영자가 문의를 확인하는 비용. 분모: 문의 1건"),
    ("접촉 업체 수 (유지 기간 합계)", [20, 30, 40], "곳", WON, "광고를 제안하는 딜러·업체 수. 월 신규가 아니라 광고 유지 개월 수 동안 모은 전체 수(재고)"),
    ("업체 전환율", [0.05, 0.10, 0.15], "%", PCT, "접촉 업체 중 광고 계약 비율. 분모: 접촉 업체 수"),
    ("업체당 월 광고 단가 (객단가)", [100000, 150000, 200000], "원/곳·월", WON, "업체 1곳이 매달 내는 광고비. 우리 매출만 적는다(남의 거래액 아님)"),
    ("CAC (업체 1곳 확보비)", [50000, 50000, 50000], "원/곳", WON, "업체 1곳을 계약시키는 영업·홍보비"),
    ("업체당 월 운영비 (변동)", [10000, 10000, 10000], "원/곳·월", WON, "계약 업체 1곳 관리비"),
    ("월 고정비", [300000, 300000, 300000], "원/월", WON, "서버·AI 툴·기타 운영비. 합계 1개 값"),
    ("광고 유지 개월 수", [12, 12, 12], "개월", WON, "업체 1곳이 광고를 내는 기간. CAC는 한 번만 내므로 이 기간으로 나눠 월 환산. SOM의 12개월과 맞춤"),
]
for i, (name, vals, unit, fmt, why) in enumerate(INPUTS):
    row = 4 + i
    s1.cell(row=row, column=1, value=name)
    for j, v in enumerate(vals):
        c = s1.cell(row=row, column=2 + j, value=v)
        c.fill = YELLOW
        c.number_format = fmt
    s1.cell(row=row, column=5, value=unit)
    s1.cell(row=row, column=6, value="[가정]")
    s1.cell(row=row, column=7, value=f"{why} · {WHY}")
    for col in range(1, 8):
        s1.cell(row=row, column=col).border = BORDER
widths(s1, [30, 13, 13, 13, 11, 8, 80])

# ── 시트 2 · 단위경제성_손익 (월 기준) ───────────────────────────
s2 = wb.create_sheet("단위경제성_손익")
s2["A1"] = "단위경제성_손익 · 월 기준 · 전부 수식 (직접 고치지 마세요)"
s2["A1"].font = Font(bold=True, size=13)
header(s2, 3, ["항목", "보수", "기준", "낙관", "단위", "계산 방법"])

ROWS2 = [
    ("월 방문자 수", lambda c: f"={I}{c}4", "명/월", WON, "입력"),
    ("월 문의 수", lambda c: f"={c}4*{I}{c}5", "건/월", WON, "방문자 × 문의율"),
    ("광고 중인 업체 수", lambda c: f"={I}{c}7*{I}{c}8", "곳", ONE, "접촉 업체 × 전환율 (매달 유지되는 수)"),
    ("월 매출", lambda c: f"={c}6*{I}{c}9", "원/월", WON, "광고 업체 수 × 업체당 광고 단가"),
    ("문의 처리비", lambda c: f"={c}5*{I}{c}6", "원/월", WON, "문의 수 × 건당 처리비"),
    ("업체 운영비", lambda c: f"={c}6*{I}{c}11", "원/월", WON, "광고 업체 수 × 업체당 운영비"),
    ("획득비 (CAC, 월 환산)", lambda c: f'=IF(ISNUMBER({c}19),{c}19*{I}{c}10,"입력 확인")', "원/월", WON, "월 신규 업체 수 × CAC"),
    ("변동비 합계", lambda c: f'=IF(ISNUMBER({c}10),SUM({c}8:{c}10),"입력 확인")', "원/월", WON, "처리비 + 운영비 + 획득비"),
    ("공헌이익", lambda c: f'=IF(ISNUMBER({c}11),{c}7-{c}11,"입력 확인")', "원/월", WON, "매출 − 변동비"),
    ("월 고정비", lambda c: f"={I}{c}12", "원/월", WON, "입력"),
    ("월 순손익", lambda c: f'=IF(ISNUMBER({c}12),{c}12-{c}13,"입력 확인")', "원/월", WON, "공헌이익 − 고정비"),
    ("업체 1곳당 남는 돈", lambda c: f'=IFERROR(IF({I}{c}13>0,{I}{c}9-{I}{c}11-{I}{c}10/{I}{c}13,"입력 확인"),"입력 확인")', "원/곳", WON, "광고 단가 − 운영비 − CAC ÷ 유지 개월 수"),
    ("BEP 광고 중인 업체 수",
     lambda c: f'=IF(ISNUMBER({c}15),IFERROR(IF({c}15>0,({c}13+{c}8)/{c}15,"달성 불가"),"달성 불가"),"입력 확인")',
     "곳", ONE, "(고정비 + 문의 처리비) ÷ 업체 1곳당 남는 돈"),
    ("BEP 접촉 업체 수", lambda c: f'=IF(ISNUMBER({c}16),IFERROR({c}16/{I}{c}8,"달성 불가"),{c}16)', "곳", ONE, "BEP 업체 수 ÷ 전환율"),
    ("흑자 여부", lambda c: f'=IF(ISNUMBER({c}14),IF({c}14>=0,"흑자","적자"),"입력 확인")', "", "@", "월 순손익 ≥ 0"),
    ("월 신규 업체 수", lambda c: f'=IFERROR(IF({I}{c}13>0,{c}6/{I}{c}13,"입력 확인"),"입력 확인")', "곳/월", ONE, "광고 중인 업체 수 ÷ 유지 개월 수 (CAC는 신규만 낸다)"),
]


def fill_rows(ws, rows):
    for i, (name, fn, unit, fmt, how) in enumerate(rows):
        row = 4 + i
        ws.cell(row=row, column=1, value=name)
        for j, col in enumerate(COLS):
            c = ws.cell(row=row, column=2 + j, value=fn(col))
            c.number_format = fmt
        ws.cell(row=row, column=5, value=unit)
        ws.cell(row=row, column=6, value=how)
        for col in range(1, 7):
            ws.cell(row=row, column=col).border = BORDER


fill_rows(s2, ROWS2)
widths(s2, [24, 14, 14, 14, 10, 46])

# ── 시트 3 · 시장규모_SOM (연 기준) ──────────────────────────────
s3 = wb.create_sheet("시장규모_SOM")
s3["A1"] = "시장규모_SOM · 연 기준 · 상향식 곱셈 (수식)"
s3["A1"].font = Font(bold=True, size=13)
header(s3, 3, ["항목", "보수", "기준", "낙관", "단위", "구분 · 계산"])
ROWS3 = [
    ("광고 중인 업체 수", lambda c: f"={S2}{c}6", "곳", ONE, "시트 2 연결"),
    ("업체당 월 광고 단가", lambda c: f"={I}{c}9", "원/곳·월", WON, "시트 1 연결 · [가정]"),
    ("개월 수", lambda c: "=12", "개월/년", WON, "1년 = 12개월 (월→연 변환)"),
    ("연 목표 시장 (SOM)", lambda c: f'=IF({I}{c}13>0,{c}4*{c}5*{c}6,"입력 확인")', "원/년", WON, "광고 업체 수 × 단가 × 12 · 상향식"),
]
fill_rows(s3, ROWS3)
s3["A9"] = "TAM · SAM (공식 통계 분모)"
s3["A9"].font = Font(bold=True)
s3["A10"] = "TAM 분모: [확인 필요: 부산에서 광고 가능한 딜러·정비·보관 업체 수, 출처 URL·연도·단위]"
s3["A11"] = "SAM 분모: [확인 필요: 위 업체 중 실제 접촉 가능하고 상품이 맞는 업체 수]"
s3["A12"] = "TAM·SAM은 업체 수 근거가 없어 비워 두었습니다. SOM은 [가정]에 따른 목표 매출입니다."
widths(s3, [26, 16, 16, 16, 11, 46])

out = Path(__file__).with_name("model.xlsx")
wb.save(out)
print(f"{out.name} 생성 완료")
