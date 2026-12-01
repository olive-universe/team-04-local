import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Anchor,
  ArrowUpRight,
  ClipboardCheck,
  FileSignature,
  Globe,
  MessageCircle,
  Search,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { MarineVisual, hasMarineImage } from "@/components/features/marine-visual";
import { BOARD_CATEGORIES } from "@/types/board";

const TITLE = "마린딜러 커뮤니티 · 중고 요트 거래 전에 한 번 더 확인하세요";
const DESCRIPTION =
  "부산 요트·선박을 사고팔 때의 경험과 정보를 나누는 커뮤니티와 거래 전 확인 가이드입니다.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, locale: "ko_KR", type: "website" },
};

const CATEGORY_ICON: Record<string, LucideIcon> = {
  prepurchase: Search,
  japan_import: Globe,
  inspection: ClipboardCheck,
  contract: FileSignature,
  dispute: ShieldAlert,
  delivery: Anchor,
  general: MessageCircle,
};

/** 거래 가이드 국내 4단계 요약 (문구는 /guide 페이지와 같은 내용을 줄인 것) */
const GUIDE_STEPS = [
  { n: 1, image: "guide-1-documents.jpg", title: "선박검사증서·등록원부 조회", body: "실제 소유자 본인인지, 압류·저당이 있는지 먼저 확인합니다.", alt: "서류를 확인하는 책상" },
  { n: 2, image: "guide-2-engine.jpg", title: "선체식별번호·엔진 번호 대조", body: "각인된 번호와 서류의 번호가 같은지 사진으로 대조합니다.", alt: "엔진 명판" },
  { n: 3, image: "guide-3-berth.jpg", title: "검사 유효기간·계류지 승계", body: "검사 유효기간과 정박 자리 승계 조건을 계약서에 적습니다.", alt: "부두에 묶인 요트" },
  { n: 4, image: "guide-4-sea-trial.jpg", title: "시운전 확인 후 잔금 지급", body: "시동·기어·조타와 선체 하부를 확인한 뒤 잔금을 지급합니다.", alt: "바다를 달리는 보트" },
] as const;

function SectionTitle({ strong, rest }: { strong: string; rest: string }) {
  return (
    <h2 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">
      {strong} <span className="font-bold text-slate-500">{rest}</span>
    </h2>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-4 pt-10">
      {/* 맨 위: 큰 제목과 오른쪽 링크 */}
      <section aria-labelledby="home-title">
        <div className="grid items-end gap-5 md:grid-cols-[1fr_260px]">
          <div>
            <h1
              id="home-title"
              className="text-3xl font-black leading-tight tracking-tight text-navy sm:text-5xl"
            >
              중고 요트,
              <br />
              거래 전에 한 번 더 확인하세요.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
              부산 요트·선박을 사고팔 때의 경험과 정보를 나누는 커뮤니티입니다. 거래 전에 확인할 순서를 가이드로 보고,
              모르는 건 게시판에서 물어보세요.
            </p>
          </div>
          <ul className="space-y-1 text-sm font-semibold md:text-right">
            <li>
              <Link href="/guide" className="inline-flex min-h-[44px] items-center gap-1 text-[#0066cc] hover:underline">
                거래 전 확인 가이드 보기 <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden />
              </Link>
            </li>
            <li>
              <Link href="/board" className="inline-flex min-h-[44px] items-center gap-1 text-[#0066cc] hover:underline">
                게시판 둘러보기 <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden />
              </Link>
            </li>
          </ul>
        </div>
        <MarineVisual
          name="hero-harbor.jpg"
          alt="이른 아침 마리나에 정박한 요트"
          ratio="21/9"
          priority
          className="mt-8"
        />
      </section>

      {/* 분야별로 찾기 */}
      <section aria-labelledby="home-categories" className="mt-14">
        <div id="home-categories">
          <SectionTitle strong="분야별로 찾기." rest="궁금한 주제의 글만 모아 볼 수 있어요." />
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {BOARD_CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICON[c.id] ?? MessageCircle;
            return (
              <li key={c.id}>
                <Link
                  href={`/board?c=${c.id}`}
                  className="flex h-full min-h-[96px] flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-slate-400"
                >
                  <Icon className="size-6 text-navy" strokeWidth={1.5} aria-hidden />
                  <span className="text-base font-extrabold text-navy">{c.label}</span>
                  <span className="text-xs leading-snug text-slate-500">{c.hint}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 거래 전 확인 가이드: 가로로 넘기는 카드 */}
      <section aria-labelledby="home-guide" className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div id="home-guide">
            <SectionTitle strong="거래 전 확인 가이드." rest="순서대로 확인해 보세요." />
          </div>
          <Link href="/guide" className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-[#0066cc] hover:underline">
            전체 보기 <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden />
          </Link>
        </div>
        <ol
          role="region"
          aria-label="거래 전 확인 가이드 단계 카드"
          tabIndex={0}
          className="mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3"
        >
          {GUIDE_STEPS.map((s) => (
            <li key={s.n} className="w-[264px] shrink-0 snap-start">
              <Link
                href="/guide"
                className="block h-full overflow-hidden rounded-lg border border-slate-200 bg-white transition-colors hover:border-slate-400"
              >
                <MarineVisual name={s.image} alt={s.alt} ratio="4/3" rounded={false} className="border-0 border-b" />
                <div className="p-4">
                  <p className="text-sm font-extrabold text-slate-500">{s.n}단계</p>
                  <h3 className="mt-1 text-base font-extrabold leading-snug text-navy">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
                </div>
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-slate-500">
          이 가이드는 안내일 뿐 법률 자문이나 거래 보호가 아닙니다. 법령·기관 절차는 확인 전입니다.
        </p>
      </section>

      {/* 어두운 강조 구간 */}
      <section aria-labelledby="home-ask" className="relative mt-14 overflow-hidden rounded-lg bg-navy">
        {hasMarineImage("band-night-harbor.jpg") && (
          <Image
            src="/images/band-night-harbor.jpg"
            alt=""
            fill
            sizes="(min-width: 1024px) 960px, 100vw"
            className="object-cover opacity-40"
          />
        )}
        <div className="relative px-6 py-14 text-center sm:py-20">
          <h2 id="home-ask" className="text-3xl font-black tracking-tight text-white sm:text-4xl">
            모르는 건, 물어보세요.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-200">
            궁금한 점을 올리면 다른 이용자가 경험을 나눌 수 있습니다. 게시판의 글은 이용자 개인의 경험·의견이며,
            마린딜러가 확인하거나 검토한 내용이 아닙니다.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/board/new"
              className="inline-flex min-h-[48px] items-center rounded-lg bg-white px-5 text-base font-bold text-navy hover:bg-slate-100"
            >
              새 글 쓰기
            </Link>
            <Link
              href="/board"
              className="inline-flex min-h-[48px] items-center rounded-lg border border-slate-400 px-5 text-base font-bold text-white hover:bg-white/10"
            >
              게시판 보기
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
