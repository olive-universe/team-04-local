"use client";

interface JapanImportEscrowTimelineProps {
  title?: string;
  marinaLocation?: string;
  priceManwon?: number;
}

/**
 * 거래 단계 안내. 기간·평균·비용은 제시하지 않고(출처 없음), 단계마다 당사자가 직접 확인할 것만 적음.
 * 마린딜러는 실사·통관·검사·결제를 대신 하지 않음.
 */
const IMPORT_STEPS = [
  {
    step: "01",
    title: "현지 상태 확인",
    desc: "엔진 냉간 시동, 압축 상태, 선체 하부 균열, 계기판 작동 여부를 판매자에게 촬영 자료로 요청해 확인합니다.",
    milestoneDoc: "점검 사진 · 영상",
    escrowSplit: "상태 자료 확인",
  },
  {
    step: "02",
    title: "일본 수출말소와 수출 서류",
    desc: "수출말소 증명서와 원산지 관련 서류를 판매자에게 요청해 준비 상황을 확인합니다.",
    milestoneDoc: "수출말소 서류 · 선적 서류",
    escrowSplit: "수출 서류 확인",
  },
  {
    step: "03",
    title: "국내 입항과 수입 통관",
    desc: "통관 절차와 관세·부가세 등 비용은 관세사 같은 전문가에게 직접 확인합니다. 세율은 공식 안내를 확인하세요.",
    milestoneDoc: "수입신고 서류",
    escrowSplit: "통관 서류 확인",
  },
  {
    step: "04",
    title: "국내 안전검사",
    desc: "국내 검사 기준에 맞는 안전 설비와 서류를 갖춰 검사를 받습니다. 검사 기관과 절차는 선종과 크기에 따라 다르므로 공식 안내를 확인하세요.",
    milestoneDoc: "검사 결과 서류",
    escrowSplit: "검사 결과 확인",
  },
  {
    step: "05",
    title: "등록과 인도",
    desc: "관할 기관에 등록하고 번호판 부착과 인도 조건을 확인합니다. 등록 기관도 선종과 크기에 따라 다릅니다.",
    milestoneDoc: "등록 서류 · 인수 확인서",
    escrowSplit: "등록·인도 확인",
  },
];

const DOMESTIC_STEPS = [
  {
    step: "01",
    title: "실물 계류장 방문 확인 · 해상 시운전",
    desc: "판매자 입회하에 엔진 시간, 하부 상태, 주요 장비의 정상 작동을 직접 확인합니다. 가능하면 정비·검수 경험이 있는 분과 함께 가세요.",
    milestoneDoc: "현장 확인 체크리스트",
    escrowSplit: "현장 상태 확인",
  },
  {
    step: "02",
    title: "등록원부 권리 확인과 서류 점검",
    desc: "등록원부의 소유자와 압류·저당 여부를 직접 확인하고, 양도 서류를 당사자가 서로 점검합니다. 마린딜러가 대신 검증하지 않습니다.",
    milestoneDoc: "등록원부 · 양도 서류",
    escrowSplit: "권리·서류 확인",
  },
  {
    step: "03",
    title: "명의이전과 인도 확인",
    desc: "구매자 명의로 등록이 정상 처리되었는지, 인도 조건을 충족했는지 당사자 간에 확인합니다.",
    milestoneDoc: "새 등록 서류",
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
        <div className="border-b border-slate-100 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
              {isJapan ? "5-STEP IMPORT GUIDE" : "SAFE TRANSFER GUIDE"}
            </span>
            <h3 className="text-base font-extrabold text-slate-900">
              {isJapan
                ? "일본 현지 계류 매물, 인수까지 확인할 5단계"
                : "국내 매물 확인과 명의이전 3단계"}
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {isJapan
              ? "단계별로 당사자가 직접 확인할 서류와 자료를 안내합니다. 걸리는 기간과 비용은 상황에 따라 크게 달라 제시하지 않습니다."
              : "원부 권리관계 확인부터 명의이전 등록까지 확인할 서류와 절차를 안내합니다."}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-5">
          {steps.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition hover:border-blue-300 hover:bg-white"
            >
              <div>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-extrabold text-white">
                  {item.step}
                </span>
                <h4 className="mt-2.5 text-xs font-extrabold leading-snug text-slate-900">{item.title}</h4>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">{item.desc}</p>
              </div>

              <div className="mt-3 space-y-1 border-t border-slate-200/70 pt-2.5 text-[10px]">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-400">자료</span>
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
