import Link from "next/link";
import { BookOpen, ShieldAlert } from "lucide-react";

interface BrokerDisclaimerProps {
  isJapanImport?: boolean;
}

export function BrokerDisclaimer({ isJapanImport = false }: BrokerDisclaimerProps) {
  return (
    <aside className="my-6 rounded-2xl border border-slate-300 bg-slate-100 p-5 text-xs leading-relaxed text-slate-700">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
          <ShieldAlert className="size-4 text-amber-600" aria-hidden />
          <span>거래 유의사항 및 중개 책임 고지</span>
        </div>
        <Link
          href={isJapanImport ? "/guide?tab=japan" : "/guide?tab=korea"}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-900 hover:bg-slate-50"
        >
          <BookOpen className="size-3.5 text-amber-600" aria-hidden />
          <span>{isJapanImport ? "일본배 직수입 거래 가이드 보기" : "국내 선박 안전 거래 가이드 보기"}</span>
        </Link>
      </div>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>
          본 플랫폼은 매물 광고 등록 시스템만을 제공하며, 판매자가 직접 등록한 내용에 대한 모든 책임은 판매자에게 있습니다.
        </li>
        <li>
          선박 구매 시 선박검사증서, 등록원부(압류·저당 여부), 실제 선체·엔진 상태, 선체식별번호(HIN) 조회로 직접 정보를 확인하세요.
          {isJapanImport && " 일본 직수입 매물의 경우 일본 수출말소증명서 및 KOMSA 신규검사 조건을 반드시 확인하시기 바랍니다."}
        </li>
        <li>
          본 플랫폼은 통신판매중개자로 통신판매 당사자가 아니며, 상품·거래정보, 거래에 대하여 책임을 지지 않습니다.
        </li>
      </ul>
    </aside>
  );
}
