import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CheckCircle2, ChevronDown, FileCheck2, ShieldAlert, Ship } from "lucide-react";
import { MarineVisual } from "@/components/features/marine-visual";

interface GuidePageProps {
  searchParams: Promise<{ tab?: string }>;
}

type Step = {
  title: string;
  body: ReactNode;
  /** 관련 게시판 분야(/board?c=…) */
  category: string;
  /** public/images 안의 이미지 파일 이름(없으면 이미지 칸을 만들지 않는다) */
  image?: string;
  imageAlt?: string;
  /** 법령·기관 절차처럼 아직 확인하지 못한 부분을 밝히는 글 */
  note?: string;
};

/* 단계 제목과 설명 문장은 기존 가이드 글을 그대로 옮겼다(일본 3단계는 2026-11-30 정리된 최신 문구).
   달라진 점: 접기·펼치기, 관련 글 링크, 이미지 칸, 확인 필요 표시. */
const KOREA_STEPS: Step[] = [
  {
    title: "1단계. 선박검사증서 및 등록원부(압류·저당) 조회",
    body: (
      <>
        판매자에게 <strong>선박검사증서(또는 선박국적증서)</strong> 사본과 관할 시·군·구청 발급 <strong>선박 등록원부</strong>를 요청해 실제 소유자 본인 여부와 근저당·압류 설정 내역을 먼저 확인합니다.
      </>
    ),
    category: "prepurchase",
    image: "guide-1-documents.jpg",
    imageAlt: "서류를 확인하는 책상",
    note: "등록원부 발급 기관과 조회 방법은 [확인 필요]입니다.",
  },
  {
    title: "2단계. 선체식별번호(HIN) 및 엔진 시리얼 번호 대조",
    body: (
      <>
        선체 우현 선미 바깥쪽에 각인된 <strong>선체식별번호(HIN)</strong>와 엔진 본체 명판의 <strong>엔진 모델·일련번호</strong>가 서류상 기재된 번호와 일치하는지 직접 사진으로 대조합니다. (서류와 엔진 마력이 다를 경우 정기검사 불합격 사유가 됩니다.)
      </>
    ),
    category: "inspection",
    image: "guide-2-engine.jpg",
    imageAlt: "엔진 명판",
  },
  {
    title: "3단계. KOMSA 정기·중간검사 유효기간 및 계류지 승계 확인",
    body: (
      <>
        한국해양교통안전공단(KOMSA) 검사 유효기간이 얼마나 남았는지 확인하고, 마리나 또는 어촌계 계류 선석(정박 자리)이 함께 승계되는 조건인지 별도 이동해야 하는지 계약서에 명시합니다.
      </>
    ),
    category: "contract",
    image: "guide-3-berth.jpg",
    imageAlt: "부두에 묶인 요트",
    note: "검사 주체(KOMSA) 표기와 검사 유효기간 확인 방법은 [확인 필요]입니다.",
  },
  {
    title: "4단계. 해상 시운전 및 선저 하부 상태 확인 후 잔금 지급",
    body: (
      <>
        냉간 시동 여부, 냉각수(검수구) 배출 상태, 전진·후진 기어 변속 충격, 조타(핸들) 유압 누유 및 선체 하부 파손 여부를 확인한 뒤 소유권 이전 서류와 맞바꾸어 잔금을 지급합니다.
      </>
    ),
    category: "delivery",
    image: "guide-4-sea-trial.jpg",
    imageAlt: "바다를 달리는 보트",
    note: "이 사이트는 대금을 보관하거나 보내지 않습니다.",
  },
];

const JAPAN_STEPS: Step[] = [
  {
    title: "1단계. 일본 매물 제원 확인 및 현지 실물·엔진 검수",
    body: (
      <>
        게시글의 <strong>한국어 요약 제원(선외기/선내기 구분, 육상 거치 보관 여부, 엔진 가동시간)</strong>을 확인한 뒤, 수입대행 딜러를 통해 일본 현지 판매처의 시동 영상과 선체 하부 상세 사진을 추가로 받아 상태를 검증합니다.
      </>
    ),
    category: "japan_import",
  },
  {
    title: "2단계. 일본 현지 수출말소증명서 발급 및 해상 선적",
    body: (
      <>
        매입 확정 후 일본 소형선박기구(JCI)에서 <strong>수출말소등록증명서</strong>를 발급받고, 규슈(하카타·모지) 또는 혼슈 항구에서 RORO선·컨테이너·자항 방식으로 국내 항구(부산·마산·광양 등)로 선적합니다.
      </>
    ),
    category: "japan_import",
    note: "발급 기관과 절차는 [확인 필요]입니다.",
  },
  {
    title: "3단계. 국내 보세구역 입항 통관 및 관·부가세 납부",
    body: (
      <>
        선박이 국내 항구에 도착하면 관세사를 통해 수입신고를 진행하며, <strong>관세와 부가가치세</strong>를 납부한 뒤 <strong>수입신고필증</strong>을 발급받습니다. 세율과 과세 기준은 관세청 등 공식 안내에서 직접 확인하세요.
      </>
    ),
    category: "japan_import",
  },
  {
    title: "4단계. KOMSA 신규 안전검사 수검 및 국내 선박 등록",
    body: (
      <>
        <strong>수입신고필증, 일본 수출말소증명서, 선체·엔진 도면 및 제원표</strong>를 갖춰 한국해양교통안전공단(KOMSA) 신규검사를 통과한 후, 관할 시·군·구청에 레저선박 또는 어선으로 등록하면 운항이 가능합니다.
      </>
    ),
    category: "contract",
    note: "검사 주체(KOMSA) 표기와 등록 기관·절차는 [확인 필요]입니다.",
  },
];

function StepList({ steps, icon: Icon, iconClass }: { steps: Step[]; icon: typeof CheckCircle2; iconClass: string }) {
  return (
    <div className="space-y-3">
      {steps.map((s, i) => (
        <details key={s.title} open={i === 0} className="group rounded-lg border border-slate-200 bg-slate-50">
          <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-2 px-5 py-3 [&::-webkit-details-marker]:hidden">
            <Icon className={`size-5 shrink-0 ${iconClass}`} strokeWidth={1.5} aria-hidden />
            <h2 className="flex-1 text-lg font-extrabold text-slate-900">{s.title}</h2>
            <ChevronDown className="size-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180" strokeWidth={1.5} aria-hidden />
          </summary>
          <div className={`grid gap-4 px-5 pb-5 ${s.image ? "sm:grid-cols-[200px_1fr]" : ""}`}>
            {s.image && <MarineVisual name={s.image} alt={s.imageAlt ?? ""} ratio="4/3" />}
            <div>
              <p className="text-base leading-relaxed text-slate-700">{s.body}</p>
              {s.note && <p className="mt-2 text-sm leading-relaxed text-slate-500">{s.note}</p>}
              <Link
                href={`/board?c=${s.category}`}
                className="mt-3 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-[#0066cc] hover:underline"
              >
                이 단계 관련 글 보기 <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden />
              </Link>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}

async function GuideDynamicContent({ searchParams }: GuidePageProps) {
  await connection();
  const { tab } = await searchParams;
  const activeTab = tab === "japan" ? "japan" : "korea";

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 text-slate-900">
      {/* 상단 네비게이션 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <Link
          href="/board"
          className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-extrabold text-slate-900 hover:bg-slate-100"
        >
          <ArrowLeft className="size-4" />
          <span>게시판으로 돌아가기</span>
        </Link>

        <div className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <Ship className="size-5 text-amber-500" />
          <span>선박 안전 거래 가이드</span>
        </div>
      </div>

      {/* 한국 / 일본 탭 전환 버튼 (국기 그림글자는 DESIGN-RULES.md의 "이모지 금지"에 따라 뺐다) */}
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-100 p-2">
        <Link
          href="/guide?tab=korea"
          aria-current={activeTab === "korea" ? "page" : undefined}
          className={`flex min-h-[52px] items-center justify-center rounded-xl px-4 text-center text-base font-extrabold transition ${
            activeTab === "korea"
              ? "bg-slate-900 text-white shadow-2xs"
              : "bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          한국 국내 선박 거래 가이드
        </Link>
        <Link
          href="/guide?tab=japan"
          aria-current={activeTab === "japan" ? "page" : undefined}
          className={`flex min-h-[52px] items-center justify-center rounded-xl px-4 text-center text-base font-extrabold transition ${
            activeTab === "japan"
              ? "bg-slate-900 text-white shadow-2xs"
              : "bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          일본 선박 직수입 거래 가이드
        </Link>
      </div>

      {/* 탭별 본문 내용 */}
      {activeTab === "korea" ? (
        <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <header className="border-b border-slate-200 pb-4">
            <span className="inline-block rounded-lg bg-blue-100 px-3 py-1 text-xs font-extrabold text-blue-900">
              국내 중고 선박 직거래·중개 체크리스트
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
              한국 국내 선박 안전 거래 가이드 (4단계)
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              계약금 및 잔금을 송금하시기 전에 아래 4가지 항목을 반드시 순서대로 확인하세요.
            </p>
          </header>
          <StepList steps={KOREA_STEPS} icon={CheckCircle2} iconClass="text-blue-600" />
        </section>
      ) : (
        <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <header className="border-b border-slate-200 pb-4">
            <span className="inline-block rounded-lg bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
              일본 현지 매물 수입대행 및 통관·등록 안내
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
              일본 선박 직수입 거래 가이드 (4단계)
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              일본 현지 보트·요트를 국내로 반입할 때 진행되는 표준 절차와 비용 구조입니다.
            </p>
          </header>
          <StepList steps={JAPAN_STEPS} icon={FileCheck2} iconClass="text-amber-600" />
        </section>
      )}

      {/* 보배드림식 공통 중개 면책 고지 박스 */}
      <aside className="rounded-2xl border border-slate-300 bg-slate-100 p-5 text-xs leading-relaxed text-slate-700">
        <div className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
          <ShieldAlert className="size-4 text-amber-600" />
          <span>거래 유의사항 및 중개 책임 고지</span>
        </div>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            본 플랫폼은 매물 등록 시스템만을 제공하며, 판매자(수입대행 딜러)가 직접 등록한 내용 및 거래 조건에 대한 모든 책임은 판매자에게 있습니다.
          </li>
          <li>
            선박 구매 및 수입 의뢰 시 선박검사증서, 수출말소증명서, 실제 선체·엔진 상태, 선체식별번호(HIN) 조회를 통해 정확한 옵션과 제원을 직접 확인하시기 바랍니다.
          </li>
          <li>
            본 플랫폼은 통신판매중개자로서 통신판매의 당사자가 아니며, 상품·거래정보 및 거래에 대하여 일체의 책임을 지지 않습니다.
          </li>
        </ul>
      </aside>
    </main>
  );
}

export default function GuidePageWrapper(props: GuidePageProps) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl p-6 text-sm text-slate-500">가이드 불러오는 중...</div>}>
      <GuideDynamicContent {...props} />
    </Suspense>
  );
}
