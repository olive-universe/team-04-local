"use client";

interface JapanInspectionReportProps {
  title?: string;
  marinaLocation?: string;
  engineSpec?: string;
  engineHours?: number;
}

/**
 * 일본 현지 계류 매물을 계약하기 전에 판매자에게 요청할 자료 체크리스트.
 * 마린딜러는 현지 실사·검수를 하지 않으므로 점검 결과나 통관 실적을 보여 주지 않음.
 */
export function JapanInspectionReport({
  title = "",
  marinaLocation = "",
  engineSpec = "",
  engineHours = 0,
}: JapanInspectionReportProps) {
  const combined = `${title} ${marinaLocation}`;
  const isJapan =
    combined.includes("[일본") ||
    combined.includes("일본") ||
    combined.includes("요코하마") ||
    combined.includes("후쿠오카");

  if (!isJapan) return null;

  const isYanmar = title.includes("얀마") || title.includes("EX28");

  const requestItems = isYanmar
    ? [
        { area: "선체·하부 상태", detail: "선체 하부(선저)와 선체 수분 상태를 확인할 수 있는 사진과 측정 기록을 요청하세요." },
        { area: "선내기 디젤 엔진", detail: "표시된 가동시간의 근거와 정비 기록(오일·냉각수 계통)을 요청하고, 시동·배기 상태 영상을 받아 보세요." },
        { area: "조타·전장·빌지펌프", detail: "조타 장치와 빌지펌프가 작동하는 영상을 요청하세요." },
        { area: "수출말소·선체식별번호(HIN) 서류", detail: "수출 관련 서류 사본과 선체에 새겨진 식별번호 사진을 요청하고, 서류의 번호와 직접 대조하세요." },
      ]
    : [
        { area: "선체·트랜섬 상태", detail: "트랜섬(선미 판) 균열과 침수 흔적을 확인할 수 있는 사진을 요청하세요." },
        { area: "선외기 엔진", detail: "표시된 가동시간의 근거와 진단기 출력 결과, 정비 기록을 요청하고 시동 영상을 받아 보세요." },
        { area: "항해장비·전기계통", detail: "GPS·어탐기와 배터리 계통이 작동하는 영상을 요청하세요." },
        { area: "수출말소·선체식별번호(HIN) 서류", detail: "수출 관련 서류 사본과 선체에 새겨진 식별번호 사진을 요청하고, 서류의 번호와 직접 대조하세요." },
      ];

  return (
    <section className="my-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="border-b border-slate-100 pb-3">
        <span className="inline-block rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
          계약 전 확인 체크리스트
        </span>
        <h3 className="mt-1.5 text-base font-bold text-slate-900">
          일본 현지 계류 매물, 판매자에게 요청할 자료
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          이 화면은 점검 결과가 아니라 <strong>확인할 항목 안내</strong>입니다. 마린딜러는 현지 실사나 검수를 하지
          않으며, 아래 자료는 판매자에게 직접 요청해 확인해야 합니다.
        </p>
      </div>

      <div className="mt-4">
        <p className="text-xs font-bold text-slate-700">
          요청할 자료 (판매자 기재: {engineSpec || "엔진 정보 없음"} · 가동 {engineHours}시간)
        </p>
        <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
          {requestItems.map((row) => (
            <div key={row.area} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{row.area}</span>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                  직접 확인
                </span>
              </div>
              <p className="mt-1 text-slate-600">{row.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600">
        수입 비용과 걸리는 기간은 선박, 시기, 통관 방식에 따라 크게 달라지므로 평균이나 사례를 제시하지 않습니다.
        실제 견적은 관세사·운송업체 등 전문가에게 직접 문의하세요.
      </p>
    </section>
  );
}
