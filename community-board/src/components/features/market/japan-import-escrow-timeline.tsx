"use client";

interface JapanImportEscrowTimelineProps {
  title?: string;
  marinaLocation?: string;
  priceManwon?: number;
}

const IMPORT_STEPS = [
  {
    step: "01",
    duration: "D+1 ~ 3일",
    title: "일본 현지 마리나 실사 · 영상 리포트",
    desc: "엔진 냉간 시동, 압축 압력, 선체 하부(선저) 크랙 및 계기판 작동 여부를 현지 검수팀이 촬영해 전달합니다.",
    milestoneDoc: "실사 리포트 · 원본 영상",
    escrowSplit: "실사 조건 확인",
  },
  {
    step: "02",
    duration: "D+4 ~ 10일",
    title: "일본 수출말소 등록 · RORO/컨테이너 선적",
    desc: "JCI(일본소형선박검사기구) 수출말소 증명서 발급 및 한·일 FTA 원산지증명서 확보 후 국내항으로 출항합니다.",
    milestoneDoc: "수출말소증 · 선하증권(B/L)",
    escrowSplit: "선적 서류 확인",
  },
  {
    step: "03",
    duration: "D+12 ~ 15일",
    title: "부산·마산항 입항 · 보세구역 관세 통관",
    desc: "협정관세(0% 또는 8%) 및 부가세 정산, 수입신고필증 발급을 전담 관세사가 대행합니다.",
    milestoneDoc: "수입신고필증 · FTA 협정서류",
    escrowSplit: "통관 서류 확인",
  },
  {
    step: "04",
    duration: "D+16 ~ 21일",
    title: "KOMSA 신규·임시항해 안전검사",
    desc: "한국해양교통안전공단(KOMSA) 기준에 맞춘 구명설비·항해등·소화기 세팅 및 도면·선체 검사를 수검합니다.",
    milestoneDoc: "선박검사증서 합격본",
    escrowSplit: "검사 합격 확인",
  },
  {
    step: "05",
    duration: "D+22 ~ 25일",
    title: "관할 해수청 선박 등록 · 번호판 부착 인도",
    desc: "선박국적증서(등록필증) 발급 및 선체 번호판 부착 후 지정 마리나 또는 육상 운송으로 최종 인도합니다.",
    milestoneDoc: "선박등록필증 · 최종 인수증",
    escrowSplit: "인도·등록 확인",
  },
];

const DOMESTIC_STEPS = [
  {
    step: "01",
    duration: "1단계",
    title: "실물 계류장 방문 검수 · 해상 시운전",
    desc: "선주 및 인증 딜러 입회하에 엔진 시간, 하부 상태, 주요 전장장비 정상 작동을 확인합니다.",
    milestoneDoc: "현장 검수 체크리스트",
    escrowSplit: "현장 상태 확인",
  },
  {
    step: "02",
    duration: "2단계",
    title: "선박원부 압류·저당 말소 및 서류 검증",
    desc: "등록원부상 근저당·체납 내역을 정산하고 양도증명서 및 인감서류를 플랫폼이 교차 검증합니다.",
    milestoneDoc: "선박등록원부 · 양도서류",
    escrowSplit: "권리·서류 확인",
  },
  {
    step: "03",
    duration: "3단계",
    title: "관할 청 명의이전 완료 · 인도 확인",
    desc: "구매자 명의로 선박등록필증이 정상 발급된 내역과 선박 인도 조건을 당사자 간 확인합니다.",
    milestoneDoc: "신규 선박등록필증",
    escrowSplit: "명의이전 확인",
  },
];

export function JapanImportEscrowTimeline({
  title = "",
  marinaLocation = "",
}: JapanImportEscrowTimelineProps) {
  const combined = `${title} ${marinaLocation}`;
  const isJapan =
    combined.includes("[일본") ||
    combined.includes("일본") ||
    combined.includes("요코하마") ||
    combined.includes("후쿠오카");

  const steps = isJapan ? IMPORT_STEPS : DOMESTIC_STEPS;

  return (
    <section className="my-8 space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                {isJapan ? "5-STEP IMPORT ROADMAP" : "SAFE TRANSFER GUIDE"}
              </span>
              <h3 className="text-base font-extrabold text-slate-900">
                {isJapan
                  ? "일본 현지 실사부터 국내 번호판 등록까지 5단계 프로세스"
                  : "국내 매물 안전 검수 및 명의이전 3단계 절차"}
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {isJapan
                ? "계약부터 국내 마리나 인도까지 평균 3~4주 소요되며, 단계별 필수 증빙 확인 절차를 참고할 수 있습니다."
                : "원부 권리관계 확인부터 명의이전 등록까지 주요 확인 서류와 절차를 안내합니다."}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700">
            {isJapan ? "평균 소요: 약 25일" : "평균 소요: 2~4영업일"}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-5">
          {steps.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition hover:border-blue-300 hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-extrabold text-white">
                    {item.step}
                  </span>
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                    {item.duration}
                  </span>
                </div>
                <h4 className="mt-2.5 text-xs font-extrabold leading-snug text-slate-900">
                  {item.title}
                </h4>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </div>

              <div className="mt-3 space-y-1 border-t border-slate-200/70 pt-2.5 text-[10px]">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-400">증빙</span>
                  <span className="font-bold text-slate-700">{item.milestoneDoc}</span>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-400">확인</span>
                  <span className="font-bold text-emerald-700">{item.escrowSplit}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white">
                TRANSACTION NOTICE
              </span>
              <h4 className="text-sm font-extrabold text-slate-900">
                실물·등록 서류 확인 전 성급한 송금 주의 안내
              </h4>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              본 플랫폼은 직접 결제 대행이나 대금 예치·환불 보증을 제공하지 않으며, 당사자 간 거래를
              중개·보장하지 않습니다.{" "}
              <strong className="font-bold text-slate-900">
                ① 실물·실사 확인 ② 수출말소·선적·등록원부 서류 확인 ③ 명의이전·인도 조건 확인
              </strong>{" "}
              후 거래 안전 여부를 직접 확인하시기 바랍니다.
            </p>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-2 text-center sm:w-auto">
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              <p className="text-[10px] font-bold text-slate-400">결제·환불 제공</p>
              <p className="mt-0.5 text-xs font-extrabold text-slate-800">직접 미제공</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              <p className="text-[10px] font-bold text-slate-400">거래 조건</p>
              <p className="mt-0.5 text-xs font-extrabold text-slate-800">당사자 확인</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              <p className="text-[10px] font-bold text-slate-400">문의 기록</p>
              <p className="mt-0.5 text-xs font-extrabold text-blue-700">안전 문의함</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
