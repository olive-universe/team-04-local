import Link from "next/link";
import { ClipboardCheck, Flag, Handshake, ShieldAlert } from "lucide-react";

/**
 * 문의 답변을 받은 뒤 거래를 어떻게 이어 가야 하는지 알려 주는 안내.
 * 마린딜러는 결제·예치·환불을 제공하지 않고 문의와 가이드까지만 함. 숫자·법 조문은 쓰지 않음.
 */
export function DealNextSteps() {
  return (
    <section className="my-8 rounded-2xl border border-slate-300 bg-white p-5 sm:p-6" aria-labelledby="deal-next-steps">
      <div className="flex items-center gap-2">
        <Handshake className="size-5 text-navy" aria-hidden />
        <h2 id="deal-next-steps" className="text-lg font-extrabold text-navy">
          답변을 받은 뒤, 거래는 이렇게 이어 가세요
        </h2>
      </div>

      <p className="mt-2 rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-800">
        마린딜러는 문의와 안내까지만 제공합니다. 결제 대행, 대금 예치, 환불 보증은 하지 않으며, 만남·계약·송금은
        플랫폼 밖에서 당사자끼리 이루어집니다. 그래서 아래 순서를 꼭 지켜 주세요.
      </p>

      <ol className="mt-4 space-y-3 text-base text-slate-800">
        <li className="flex gap-3">
          <ClipboardCheck className="mt-0.5 size-5 shrink-0 text-emerald-700" aria-hidden />
          <div>
            <p className="font-bold text-navy">1. 돈 이야기 전에 서류부터</p>
            <p className="text-sm text-slate-700">
              등록원부의 소유자가 판매자 본인인지, 압류·저당이 걸려 있지 않은지 직접 확인하세요. 판매자가 보내 준
              사본만 믿지 마세요.{" "}
              <Link href="/support#registry" className="font-bold text-blue-700 underline underline-offset-2">
                서류 확인 안내 보기
              </Link>
            </p>
          </div>
        </li>
        <li className="flex gap-3">
          <ClipboardCheck className="mt-0.5 size-5 shrink-0 text-emerald-700" aria-hidden />
          <div>
            <p className="font-bold text-navy">2. 실물과 시운전은 현장에서</p>
            <p className="text-sm text-slate-700">
              사진과 영상만으로 결정하지 말고, 계류장에서 선체·엔진을 보고 가능하면 시운전을 해 보세요. 혼자 판단이
              어렵다면 정비·검수 경험이 있는 분과 함께 가는 것을 권합니다.
            </p>
          </div>
        </li>
        <li className="flex gap-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden />
          <div>
            <p className="font-bold text-navy">3. 이런 요구가 나오면 멈추세요</p>
            <p className="text-sm text-slate-700">
              실물을 보여 주기 전에 먼저 입금을 요구하거나, 등록 명의와 다른 사람의 계좌를 알려 주거나, 서둘러야
              한다며 재촉하는 경우는 &quot;의심 거래&quot; 신호입니다. 사기로 단정할 수는 없지만, 확인이 끝날 때까지
              송금하지 마세요.
            </p>
          </div>
        </li>
        <li className="flex gap-3">
          <Flag className="mt-0.5 size-5 shrink-0 text-rose-600" aria-hidden />
          <div>
            <p className="font-bold text-navy">4. 이상하면 알려 주세요</p>
            <p className="text-sm text-slate-700">
              이 매물이나 글이 수상하면 화면의 &quot;신고&quot; 버튼으로 운영자에게 확인을 요청할 수 있습니다. 이미
              피해를 입으셨다면 마린딜러는 수사기관이 아니므로, 피해자 본인이 공식 기관에 직접 신고해야 합니다.
            </p>
          </div>
        </li>
      </ol>

      <p className="mt-4 text-sm text-slate-600">
        거래가 어떤 단계로 이루어지면 안전한지 한눈에 보고 싶다면{" "}
        <Link href="/demo/escrow" className="font-bold text-blue-700 underline underline-offset-2">
          에스크로 4단계 설계안 시연 (가상, 실제 결제 없음)
        </Link>
        을 참고하세요.
      </p>
    </section>
  );
}
