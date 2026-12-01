"""model.xlsx 만들기 · 요트·보트 입문자 플랫폼 (광고형) · 15일차 3교시

- 근거: market-size.md (2교시), spec/spec.md (팀 공식 v1), 강의 15-3 16쪽 1조 예시
  (매출 = 월 광고 업체 수 x 업체당 월 광고 단가, 비용 = 홍보비(변동) + 서버·운영비(고정))
- 노란 칸(입력)은 모두 비워 둔다. 팀이 정할 [가정]이라 Claude가 숫자를 넣지 않는다.
- 모든 계산 칸은 엑셀 수식(=...)이다. 노란 칸을 채우면 다시 계산된다.

실행:
    python make_model.py                 -> 같은 폴더에 model.xlsx (노란 칸 빈칸)
    python make_model.py --test 경로.xlsx -> 수식 검사용 임시 숫자를 넣은 파일 (저장소 밖에 둘 것)
"""

import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

HERE = Path(__file__).resolve().parent

YELLOW = PatternFill("solid", fgColor="FFF2CC")
BLUE = PatternFill("solid", fgColor="DDEBF7")
HEAD = PatternFill("solid", fgColor="D9D9D9")
BOLD = Font(bold=True)
TITLE = Font(bold=True, size=13)
NOTE = Font(color="666666", size=9)
thin = Side(style="thin", color="BFBFBF")
BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
WRAP = Alignment(wrap_text=True, vertical="top")

S1 = "입력_가정"
S2 = "단위경제성_손익"
S3 = "시장규모_SOM"
SCEN = ["B", "C", "D"]  # 보수 · 기준 · 낙관

WON = '#,##0"원"'
PLACE = '#,##0"곳"'
PERSON = '#,##0"명"'
MONTH = '0.0"개월"'


def ref(sheet, cell):
    return f"'{sheet}'!{cell}"


def style_row(ws, row, ncol, fill=None, font=None):
    for c in range(1, ncol + 1):
        cell = ws.cell(row=row, column=c)
        cell.border = BOX
        cell.alignment = WRAP
        if fill:
            cell.fill = fill
        if font:
            cell.font = font


# ---------------------------------------------------------------- 시트 1
def sheet_inputs(wb, test_values=None):
    ws = wb.active
    ws.title = S1
    ws["A1"] = "입력_가정 · 노란 칸만 바꿉니다 (보수 · 기준 · 낙관)"
    ws["A1"].font = TITLE
    ws["A2"] = "노란 칸은 팀이 정할 [가정: 사람이 입력]입니다. 6칸(4·5·7·8·9행 + 6행 계산값)이 모두 차야 다른 시트가 계산됩니다. 6행(광고 단가)은 11·12행을 넣으면 저절로 계산됩니다. 돈은 모두 '원' 단위."
    ws["A2"].font = NOTE

    head = ["항목", "보수", "기준", "낙관", "단위", "구분", "출처 또는 가정 까닭 · 채우려면"]
    for i, h in enumerate(head, 1):
        ws.cell(row=3, column=i, value=h)
    style_row(ws, 3, 7, HEAD, BOLD)

    rows = [
        # (행, 항목, 단위, 숫자 형식, 까닭)
        (4, "도달 · 첫해에 연락할 부산 광고 후보 업체 수 (합계)", "곳", PLACE,
         "광고 후보 = 면허·체험 교육장, 마리나·계류장, 정비업체 (iji/bm/canvas-draft.md:34). 판매자(딜러·중개)는 넣지 않음. 채우려면: 부산 업체 수부터 센다"),
        (5, "전환율 · 연락한 업체 중 광고를 낸 비율", "%", "0.0%",
         "근거 없음. 채우려면: 업체 몇 곳에 직접 물어본다"),
        (7, "CAC · 광고주 1곳을 데려오는 비용", "원/곳", WON,
         "근거 없음. 영업 출장비·홍보물 등. 한 번만 드는 돈"),
        (8, "변동비 · 광고주 1곳당 매달 드는 비용", "원/곳·월", WON,
         "근거 없음. 광고 칸 관리·정산 등. 없으면 0"),
        (9, "고정비 · 한 달 서버·운영비", "원/월", WON,
         "근거 없음. 사이트 호스팅·도구 비용 등"),
        (10, "(참고) 한 달 방문 입문자 수", "명/월", PERSON,
         "매출 식에는 들어가지 않음. 단위경제성_손익 16행(광고주 1곳당 방문자 몫)에 쓰임. 광고주에게 보여 줄 숫자"),
        (11, "광고 1칸의 월 노출 수", "회/월", '#,##0"회"',
         "광고 1칸이 한 달에 화면에 보이는 횟수. 방문자 수 x 1명이 보는 페이지 수로 어림. 근거 없음 (research/2026-12-01-yellow-cells-advertisers-ad-price.md)"),
        (12, "1,000번 노출당 단가 (CPM)", "원/1,000회", WON,
         "참고: 다모앙 공식 광고 안내 CPM 약 33~37원 (회사 발표, 큰 일반 커뮤니티, 2026-12-01 확인 · research/2026-12-01-yellow-cells-advertisers-ad-price.md). 요트처럼 좁은 대상은 다를 수 있음 [가정]"),
    ]
    for r, name, unit, fmt, why in rows:
        ws.cell(row=r, column=1, value=name)
        for col in SCEN:
            c = ws[f"{col}{r}"]
            c.number_format = fmt
            if test_values:
                c.value = test_values[r][SCEN.index(col)]
        ws.cell(row=r, column=5, value=unit)
        ws.cell(row=r, column=6, value="[가정: 사람이 입력]")
        ws.cell(row=r, column=7, value=why)
        style_row(ws, r, 7)
        for col in SCEN:
            ws[f"{col}{r}"].fill = YELLOW

    # 6행 · 업체당 월 광고 단가 = 월 노출 수 x CPM / 1000 (계산 칸)
    ws.cell(row=6, column=1, value="객단가 · 업체당 월 광고 단가 (계산)")
    for col in SCEN:
        c = ws[f"{col}6"]
        c.value = f'=IF(AND(ISNUMBER({col}11),ISNUMBER({col}12)),IFERROR({col}11*{col}12/1000,""),"")'
        c.number_format = WON
    ws.cell(row=6, column=5, value="원/곳·월")
    ws.cell(row=6, column=6, value="계산")
    ws.cell(row=6, column=7, value="계산식: 11행 월 노출 수 x 12행 CPM / 1000. 11·12행이 비면 빈칸. 팀 캔버스에 [확인 필요: 요트 업계 광고 단가] (iji/bm/canvas-draft.md:34)")
    style_row(ws, 6, 7)
    for col in SCEN:
        ws[f"{col}6"].fill = BLUE

    ws["A14"] = "보수 = 안 풀릴 때 · 기준 = 발표에서 쓸 현실 목표 · 낙관 = 잘 풀릴 때 (강의 15-3 13쪽)"
    ws["A14"].font = NOTE
    widths = {"A": 40, "B": 14, "C": 14, "D": 14, "E": 11, "F": 18, "G": 62}
    for k, v in widths.items():
        ws.column_dimensions[k].width = v
    ws.freeze_panes = "B4"


# ---------------------------------------------------------------- 시트 2
def sheet_pnl(wb):
    ws = wb.create_sheet(S2)
    ws["A1"] = "단위경제성_손익 · 자동 계산 (직접 고치지 않음)"
    ws["A1"].font = TITLE
    ws["A2"] = "모든 칸이 '입력_가정' 시트를 참조하는 수식입니다. 입력이 비어 있으면 '입력 필요'가 뜹니다. 기간은 한 달."
    ws["A2"].font = NOTE

    for i, h in enumerate(["항목", "보수", "기준", "낙관", "계산 방법"], 1):
        ws.cell(row=3, column=i, value=h)
    style_row(ws, 3, 5, HEAD, BOLD)

    def I(col, row):  # 입력 시트 셀
        return ref(S1, f"{col}{row}")

    ok = lambda col: f"{col}$4=\"예\""  # 입력 다 찼는가

    lines = [
        (4, "입력 다 찼나?", None,
         lambda c: f'=IF(COUNT({I(c,4)}:{c}9)=6,"예","아니오")',
         "입력_가정 4~9행 숫자 6칸이 모두 있으면 예"),
        (5, "광고주 수", PLACE,
         lambda c: f'=IF({ok(c)},{I(c,4)}*{I(c,5)},"입력 필요")',
         "도달 x 전환율 = 첫해에 광고를 내는 업체 수. 첫해 내내 같은 수가 매달 광고를 낸다고 봄 (중간에 그만두는 곳은 아직 넣지 않음)"),
        (6, "월 매출", WON,
         lambda c: f'=IF({ok(c)},{c}5*{I(c,6)},"입력 필요")',
         "광고주 수 x 업체당 월 광고 단가"),
        (7, "월 변동비", WON,
         lambda c: f'=IF({ok(c)},{c}5*{I(c,8)},"입력 필요")',
         "광고주 수 x 1곳당 월 변동비"),
        (8, "공헌이익 (월)", WON,
         lambda c: f'=IF({ok(c)},{c}6-{c}7,"입력 필요")',
         "월 매출 - 월 변동비"),
        (9, "광고주 1곳당 공헌이익 (월)", WON,
         lambda c: f'=IF({ok(c)},{I(c,6)}-{I(c,8)},"입력 필요")',
         "광고 단가 - 1곳당 변동비"),
        (10, "월 고정비", WON,
         lambda c: f'=IF({ok(c)},{I(c,9)},"입력 필요")',
         "입력_가정 9행"),
        (11, "월 순손익", WON,
         lambda c: f'=IF({ok(c)},{c}8-{c}10,"입력 필요")',
         "공헌이익 - 고정비 (광고주를 데려오는 CAC는 빼지 않은 값)"),
        (12, "광고주 데려오는 비용 합 (한 번)", WON,
         lambda c: f'=IF({ok(c)},{c}5*{I(c,7)},"입력 필요")',
         "광고주 수 x CAC"),
        (13, "본전(BEP)에 필요한 광고주 수", PLACE,
         lambda c: f'=IF({ok(c)},IF({c}9<=0,"본전 불가",IFERROR(ROUNDUP({c}10/{c}9,0),"계산 불가")),"입력 필요")',
         "고정비 / 1곳당 공헌이익 (올림). 1곳당 공헌이익이 0 이하이면 본전 불가"),
        (14, "CAC를 되찾는 데 걸리는 달", MONTH,
         lambda c: f'=IF({ok(c)},IF({c}9<=0,"못 되찾음",IFERROR({I(c,7)}/{c}9,"계산 불가")),"입력 필요")',
         "CAC / 1곳당 공헌이익. 광고주가 이보다 오래 남아야 남는 장사"),
        (15, "판정", None,
         lambda c: f'=IF({ok(c)},IF({c}11>=0,"월 흑자","월 적자"),"입력 필요")',
         "월 순손익이 0 이상이면 흑자"),
        (16, "(참고) 광고주 1곳당 월 방문자 몫", PERSON,
         lambda c: f'=IF({ok(c)},IF(ISNUMBER({I(c,10)}),IFERROR({I(c,10)}/{c}5,0),"방문자 수 입력 필요"),"입력 필요")',
         "월 방문 입문자 수 / 광고주 수. 매출 식에는 안 들어감. 광고주가 '내 광고를 몇 명이 보나'를 물을 때 쓰는 숫자"),
    ]
    for r, name, fmt, f, how in lines:
        ws.cell(row=r, column=1, value=name)
        for col in SCEN:
            c = ws[f"{col}{r}"]
            c.value = f(col)
            if fmt:
                c.number_format = fmt
        ws.cell(row=r, column=5, value=how)
        style_row(ws, r, 5)
        for col in SCEN:
            ws[f"{col}{r}"].fill = BLUE
    for r in (11, 13):
        ws.cell(row=r, column=1).font = BOLD

    for k, v in {"A": 32, "B": 16, "C": 16, "D": 16, "E": 58}.items():
        ws.column_dimensions[k].width = v
    ws.freeze_panes = "B4"


# ---------------------------------------------------------------- 시트 3
def sheet_som(wb):
    ws = wb.create_sheet(S3)
    ws["A1"] = "시장규모_SOM · market-size.md의 곱셈을 수식으로 연결"
    ws["A1"].font = TITLE
    ws["A2"] = "TAM·SAM은 사람 수, SOM은 원. 광고 모델이라 입문자 수가 바로 매출이 되지 않습니다. 면허(명)와 등록(척)은 더하지 않습니다."
    ws["A2"].font = NOTE

    for i, h in enumerate(["항목", "보수", "기준", "낙관", "단위", "구분", "출처 또는 가정 까닭"], 1):
        ws.cell(row=3, column=i, value=h)
    style_row(ws, 3, 7, HEAD, BOLD)

    lic = "해양경찰청 조종면허 현황 https://www.data.go.kr/data/15053878/fileData.do · 원본 iji/research/data/2026-11-25-해경-조종면허-현황.csv"
    official = [
        (4, "TAM · 2025년 전국 조종면허 새로 딴 사람", 13120, "명/년", lic + " 27행 '합계' · 주의: 페이지 설명은 '2024년 12월 31일 까지'인데 받은 CSV에는 2025년 행이 있음 (2026-12-01 확인, 둘 다 적음)"),
        (5, "SAM · 2025년 부산 조종면허 새로 딴 사람", 990, "명/년", "같은 CSV 27행 '부산'"),
        (6, "(참고) 2024년 부산 조종면허 새로 딴 사람", 1078, "명/년", "같은 CSV 26행 '부산'"),
    ]
    for r, name, val, unit, src in official:
        ws.cell(row=r, column=1, value=name)
        for col in SCEN:
            c = ws[f"{col}{r}"]
            c.value = val
            c.number_format = PERSON
        ws.cell(row=r, column=5, value=unit)
        ws.cell(row=r, column=6, value="공식 출처")
        ws.cell(row=r, column=7, value=src)
        style_row(ws, r, 7)

    ok = lambda col: f"'{S2}'!{col}$4=\"예\""
    calc = [
        (8, "① 광고주 수", lambda c: f"='{S2}'!{c}5", PLACE, "곳", "계산",
         "단위경제성_손익 5행 (첫해 연락 업체 수 x 전환율) = market-size.md ①"),
        (9, "② 업체당 월 광고 단가", lambda c: f"=IF(ISNUMBER({ref(S1, c + '6')}),{ref(S1, c + '6')},\"입력 필요\")",
         WON, "원/곳·월", "[가정]", "입력_가정 6행"),
        (10, "③ 광고 개월 수", None, '0"개월"', "개월/년", "[가정]",
         "월 단가를 연 매출로 바꾸는 값 (노란 칸, 바꿀 수 있음)"),
        (11, "SOM · 첫해 광고 매출", lambda c: f'=IF({ok(c)},{c}8*{c}9*{c}10,"입력 필요")',
         WON, "원/년", "계산", "① x ② x ③ (상향식 곱셈)"),
        (13, "(참고) 첫해 목표 이용자 수", None, PERSON, "명/년", "[가정: 사람이 입력]",
         "SAM 990명 가운데 몇 명이 올지. 매출 식에는 들어가지 않음"),
        (14, "(참고) 목표 이용자 / SAM", lambda c: f'=IF(ISNUMBER({c}13),IFERROR({c}13/{c}5,0),"입력 필요")',
         "0.0%", "%", "계산", "목표 이용자 수 / 990"),
    ]
    for r, name, f, fmt, unit, kind, why in calc:
        ws.cell(row=r, column=1, value=name)
        for col in SCEN:
            c = ws[f"{col}{r}"]
            if f:
                c.value = f(col)
                c.fill = BLUE
            elif r == 10:
                c.value = 12
                c.fill = YELLOW
            else:
                c.fill = YELLOW
            if fmt:
                c.number_format = fmt
        ws.cell(row=r, column=5, value=unit)
        ws.cell(row=r, column=6, value=kind)
        ws.cell(row=r, column=7, value=why)
        style_row(ws, r, 7)
        for col in SCEN:  # style_row가 채우기를 지우지 않도록 다시 칠함
            ws[f"{col}{r}"].fill = BLUE if f else YELLOW
    ws.cell(row=11, column=1).font = BOLD

    for k, v in {"A": 40, "B": 16, "C": 16, "D": 16, "E": 11, "F": 18, "G": 70}.items():
        ws.column_dimensions[k].width = v
    ws.freeze_panes = "B4"


def build(out_path, test_values=None):
    wb = Workbook()
    sheet_inputs(wb, test_values)
    sheet_pnl(wb)
    sheet_som(wb)
    wb.save(out_path)
    return out_path


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--test":
        # 수식이 움직이는지 보려는 임시 숫자. 근거 없는 값이므로 저장소에 두지 않는다.
        demo = {
            4: [10, 20, 30], 5: [0.1, 0.2, 0.3], 11: [2000000, 4000000, 6000000], 12: [50, 50, 50],
            7: [50000, 50000, 50000], 8: [10000, 10000, 10000], 9: [500000, 500000, 500000],
            10: [100, 200, 300],
        }
        print(build(sys.argv[2], demo))
    else:
        print(build(HERE / "model.xlsx"))
