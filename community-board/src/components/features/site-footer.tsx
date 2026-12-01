import Link from "next/link";

/**
 * 사이트 바닥글 (2026-11-30 · 완성도 1단계).
 * 구조는 참고 영상의 사이트 지도형 바닥글을 따르고, 모양은 marine-dealer/DESIGN-RULES.md를 따른다
 * (배경 #F8F9FA · 1px #E2E8F0 테두리 · 그림자·이모지 없음 · 모서리는 rounded-md 이하).
 * 이용약관·개인정보 처리 안내는 법무 확인 전이라 글을 지어내지 않고 "준비 중"으로만 적는다.
 */
const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "둘러보기",
    links: [
      { href: "/board", label: "거래 · 정비 커뮤니티" },
      { href: "/guide", label: "거래 전 확인 가이드" },
      { href: "/market", label: "회원 매물장터" },
      { href: "/support", label: "선박서류 · 고객안내" },
    ],
  },
  {
    title: "내 활동",
    links: [
      { href: "/login", label: "로그인" },
      { href: "/profile", label: "내 정보 · 인증딜러 신청" },
      { href: "/market/new", label: "내 배 팔기" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-[#F8F9FA]" aria-label="사이트 안내">
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <div className="grid gap-8 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-sm font-extrabold text-[#0B192C]">{col.title}</h2>
              <ul className="mt-3 space-y-1">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="inline-flex min-h-[36px] items-center text-sm text-slate-600 hover:text-[#0B192C] hover:underline"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h2 className="text-sm font-extrabold text-[#0B192C]">이용 안내</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              이 플랫폼은 통신판매중개자로서 통신판매의 당사자가 아니며, 상품·거래정보 및 거래에 대하여 책임을
              지지 않습니다. 서류와 실제 선체·엔진 상태는 직접 확인해 주세요.
            </p>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 text-sm text-slate-600">
              <Link href="/terms" className="inline-flex min-h-[36px] items-center hover:text-[#0B192C] hover:underline">
                이용약관
              </Link>
              <Link href="/privacy" className="inline-flex min-h-[36px] items-center hover:text-[#0B192C] hover:underline">
                개인정보 처리 안내
              </Link>
              <span className="text-slate-500">(준비 중 · [확인 필요: 법무 확인])</span>
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200 pt-5 text-xs leading-relaxed text-slate-500">
          <p>화면의 샘플 매물 · 금액 · 사진은 가상이거나 예시입니다. 실제 거래, 대금 보관, 현장 검수, 서류 진위 확인은 하지 않습니다.</p>
          <p className="mt-1">© 마린딜러 커뮤니티 (가칭)</p>
        </div>
      </div>
    </footer>
  );
}
