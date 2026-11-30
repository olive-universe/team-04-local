"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Circle, Lock, RotateCcw } from "lucide-react";

/**
 * 마일스톤 에스크로 4단계 설계안을 눌러 보는 시연 화면.
 * 근거는 old/operations-standard-escrow-2026-11-30.md 2절 (옛 에스크로 중심 기준서). 비율·기간·금액은 모두 [설계 가정]이며
 * 실제 결제·예치는 없음. 금액은 가상의 매매대금으로 계산한 예시.
 */

const PRICE_MAN = 5000; // 가상 매매대금 (만 원)
const DEPOSIT_MAN = PRICE_MAN * 0.1; // 계약금 10% [설계 가정]
const BALANCE_MAN = PRICE_MAN - DEPOSIT_MAN;

const STAGES = [
  {
    title: "1단계 · 계약금 예치",
    held: `${DEPOSIT_MAN.toLocaleString("ko-KR")}만 원 보관 (대금의 10%)`,
    conditions: ["매매계약서 양측 전자서명", "검수 리포트 열람 확인", "판매자 고지 확약 완료"],
    stuck: "3영업일 안에 예치하지 않으면 계약이 자동 취소됩니다 (위약 책임 없음).",
    tags: ["10%", "3영업일"],
  },
  {
    title: "2단계 · 잔금 예치와 서류 검증",
    held: `${PRICE_MAN.toLocaleString("ko-KR")}만 원 전액 보관 (잔금 ${BALANCE_MAN.toLocaleString("ko-KR")}만 원 추가)`,
    conditions: [
      "잔금 예치 확인",
      "서류 검증 통과 (등록 명의 = 판매자, 권리 제한 없음 또는 말소 서류 첨부)",
      "AI 리스크 점수가 '고위험'이 아님",
    ],
    stuck: "서류가 맞지 않으면 보류되고, 리스크가 고위험이면 동결됩니다.",
    tags: ["90%"],
  },
  {
    title: "3단계 · 명의이전과 인도",
    held: `${PRICE_MAN.toLocaleString("ko-KR")}만 원 전액 보관`,
    conditions: [
      "명의이전 완료 확인 (새 등록증 또는 접수증)",
      "인도 체크리스트 양측 전자서명",
      "인수 검수 기간(72시간) 안에 이의 없음 또는 매수인의 '인수 확정'",
    ],
    stuck: "중대 결함이 확인되면 보관금 전액이 보류되고 재검수가 배정됩니다.",
    tags: ["14일", "72시간"],
  },
  {
    title: "4단계 · 정산",
    held: "판매자에게 지급 (플랫폼 수수료와 차감액 제외)",
    conditions: ["3단계 해제 후 2영업일 안에 지급", "차감액이 있으면 내역서를 양측에 발송"],
    stuck: "차감액이 있으면 그 금액을 빼고 지급합니다.",
    tags: ["2영업일"],
  },
] as const;

type Outcome = "repair" | "deduct" | "cancel";

const OUTCOMES: { value: Outcome; label: string; result: string }[] = [
  {
    value: "repair",
    label: "수리 가능 · 판매자가 수리에 동의",
    result: "판매자 비용으로 수리하고 재시운전을 통과하면 4단계 정산으로 넘어갑니다.",
  },
  {
    value: "deduct",
    label: "수리 가능 · 합의해서 차감",
    result: "재검수 수리 견적 금액을 매매대금에서 빼고 정산합니다.",
  },
  {
    value: "cancel",
    label: "수리 불가 또는 비용이 대금의 15% 초과",
    result: "매수인은 계약을 해제할 수 있고, 보관금 전액을 돌려받습니다.",
  },
];

export function EscrowDemo() {
  const [step, setStep] = useState(0); // 0~3: 진행 중인 단계, 4: 완료
  const [onHold, setOnHold] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const finished = step >= STAGES.length;
  const resolved = outcome !== null;

  function reset() {
    setStep(0);
    setOnHold(false);
    setOutcome(null);
  }

  function resolve(next: Outcome) {
    setOutcome(next);
    if (next !== "cancel") {
      setOnHold(false);
      setStep(3); // 재검수 통과 뒤 정산 단계로
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-5">
        <p className="flex items-center gap-2 text-base font-extrabold text-amber-900">
          <AlertTriangle className="size-5" aria-hidden />
          시연용 화면 · 실제 결제나 예치는 일어나지 않습니다
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
          <li>금액({PRICE_MAN.toLocaleString("ko-KR")}만 원)은 시연을 위한 가상 값입니다.</li>
          <li>비율·기간(10%, 3영업일, 72시간 등)은 모두 <strong>[설계 가정]</strong>이며 업계나 법정 기준이 아닙니다.</li>
          <li>
            현재 마린딜러는 결제 대행·대금 예치를 제공하지 않습니다. 실제 운영하려면 전자금융·에스크로 관련 법률 검토와
            제휴 금융기관이 필요합니다. <strong>[확인 필요: 에스크로 사업자 요건·제휴 금융기관]</strong>
          </li>
        </ul>
      </div>

      {/* 단계 표시 */}
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STAGES.map((s, i) => {
          const done = i < step || finished;
          const current = i === step && !finished;
          return (
            <li
              key={s.title}
              className={`rounded-xl border p-3 text-sm ${
                current
                  ? onHold
                    ? "border-rose-400 bg-rose-50"
                    : "border-navy bg-white ring-2 ring-navy/20"
                  : done
                    ? "border-emerald-300 bg-emerald-50"
                    : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              <div className="flex items-center gap-1.5 font-extrabold">
                {done ? (
                  <CheckCircle2 className="size-4 text-emerald-700" aria-hidden />
                ) : (
                  <Circle className="size-4" aria-hidden />
                )}
                <span>{i + 1}단계</span>
              </div>
              <p className="mt-1 text-xs leading-snug">{s.title.split(" · ")[1]}</p>
            </li>
          );
        })}
      </ol>

      {/* 현재 단계 */}
      {finished ? (
        <section className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6">
          <p className="flex items-center gap-2 text-lg font-extrabold text-emerald-900">
            <CheckCircle2 className="size-6" aria-hidden />
            {outcome === "deduct" ? "정산 완료 (수리 견적 차감 후 지급)" : "정산 완료 (가상)"}
          </p>
          <p className="mt-1 text-sm text-emerald-900">
            4단계가 모두 끝나 판매자에게 보관금이 지급되는 장면입니다. 실제 지급은 없습니다.
          </p>
        </section>
      ) : resolved && outcome === "cancel" ? (
        <section className="rounded-2xl border border-slate-300 bg-white p-6">
          <p className="text-lg font-extrabold text-navy">계약 해제 · 보관금 전액 환불 (가상)</p>
          <p className="mt-1 text-sm text-slate-700">
            이미 명의이전이 되었다면 명의를 되돌린 뒤 환불합니다. 거래가 여기서 끝납니다.
          </p>
        </section>
      ) : (
        <section className="space-y-4 rounded-2xl border border-slate-300 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-navy">{STAGES[step].title}</h2>
            <div className="flex flex-wrap gap-1.5">
              {STAGES[step].tags.map((t) => (
                <span key={t} className="rounded bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-900">
                  {t} [설계 가정]
                </span>
              ))}
            </div>
          </div>

          <p className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-base font-bold text-slate-900">
            <Lock className="size-4 shrink-0" aria-hidden />
            {onHold ? "보관금 전액 보류 중 · 어느 쪽도 일방적으로 돈을 받거나 돌려받을 수 없습니다" : STAGES[step].held}
          </p>

          {onHold ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">
                매수인이 인수 검수 기간 안에 사진·영상과 함께 이의를 냈습니다. 플랫폼이 제3자 검수원의 재검수를
                배정합니다 (5영업일 안 <strong>[설계 가정]</strong>). 재검수 결과에 따라 다음 중 하나로 갑니다.
              </p>
              <div className="grid gap-2">
                {OUTCOMES.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => resolve(o.value)}
                    className="rounded-xl border border-slate-300 bg-white p-3 text-left hover:border-navy"
                  >
                    <span className="block text-sm font-extrabold text-navy">{o.label}</span>
                    <span className="block text-xs text-slate-600">{o.result}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div>
                <p className="mb-1.5 text-sm font-extrabold text-slate-700">다음 단계로 넘어가는 조건</p>
                <ul className="space-y-1">
                  {STAGES[step].conditions.map((c) => (
                    <li key={c} className="flex items-start gap-2 text-sm text-slate-800">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <strong>막히면:</strong> {STAGES[step].stuck}
              </p>
              <p className="text-xs text-slate-500">
                플랫폼 밖에서 직접 돈을 주고받으면 에스크로 보호가 끝납니다. 이 안내는 매 단계 화면에 표시됩니다.
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="min-h-[48px] rounded-xl bg-navy px-6 text-base font-extrabold text-white"
                >
                  {step === STAGES.length - 1 ? "정산하기 (가상)" : "조건 충족 · 다음 단계로 (가상)"}
                </button>
                {step === 2 && (
                  <button
                    type="button"
                    onClick={() => setOnHold(true)}
                    className="min-h-[48px] rounded-xl border border-rose-300 bg-white px-6 text-base font-extrabold text-rose-700 hover:bg-rose-50"
                  >
                    인수 검수 중 중대 결함 발견 (가상)
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={reset}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
      >
        <RotateCcw className="size-4" aria-hidden />
        처음부터 다시 보기
      </button>
    </div>
  );
}
