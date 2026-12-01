import fs from "node:fs";
import path from "node:path";
import Image from "next/image";

/**
 * 큰 이미지 한 칸 (2026-11-30 · 완성도 2단계).
 * public/images/<name> 파일이 있으면 그 이미지를, 없으면 선으로 그린 요트 도형을 보여 준다.
 * 이미지는 ChatGPT로 만든 예시 이미지이며 요청서는 taehwan/spec/image-prompts.md에 있다.
 * 서버 컴포넌트에서만 쓴다(파일 존재를 서버에서 확인한다).
 */
type Ratio = "16/9" | "4/3" | "21/9";

const RATIO_CLASS: Record<Ratio, string> = {
  "16/9": "aspect-video",
  "4/3": "aspect-[4/3]",
  "21/9": "aspect-[21/9]",
};

export function hasMarineImage(name: string): boolean {
  try {
    return fs.existsSync(path.join(process.cwd(), "public", "images", name));
  } catch {
    return false;
  }
}

export function MarineVisual({
  name,
  alt,
  ratio,
  priority = false,
  rounded = true,
  className = "",
}: {
  name: string;
  alt: string;
  ratio: Ratio;
  priority?: boolean;
  rounded?: boolean;
  className?: string;
}) {
  const has = hasMarineImage(name);
  return (
    <div
      className={`relative overflow-hidden border border-slate-200 bg-slate-100 ${rounded ? "rounded-lg" : ""} ${RATIO_CLASS[ratio]} ${className}`}
    >
      {has ? (
        <>
          <Image
            src={`/images/${name}`}
            alt={alt}
            fill
            sizes="(min-width: 1024px) 960px, 100vw"
            priority={priority}
            className="object-cover"
          />
          <span className="absolute bottom-2 right-2 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            AI로 만든 예시 이미지
          </span>
        </>
      ) : (
        <BoatFallback label={alt} />
      )}
    </div>
  );
}

/** 이미지가 없을 때 쓰는 선 그림. 단색 바탕과 네이비 선 하나(1.5px)만 쓴다. */
function BoatFallback({ label }: { label: string }) {
  const stroke = { stroke: "#0B192C", strokeWidth: 1.5, fill: "none", vectorEffect: "non-scaling-stroke" as const };
  return (
    <svg
      viewBox="0 0 160 90"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      className="absolute inset-0 size-full"
    >
      <g opacity="0.55" strokeLinecap="round" strokeLinejoin="round">
        <path d="M80 62V20" {...stroke} />
        <path d="M80 22L80 58L57 58Z" {...stroke} />
        <path d="M84 27L84 58L105 58Z" {...stroke} />
        <path d="M50 62H110L102 73H58Z" {...stroke} />
        <path d="M14 78q8-5 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0" {...stroke} />
        <path d="M30 85q8-5 16 0t16 0t16 0t16 0t16 0t16 0" {...stroke} />
      </g>
    </svg>
  );
}
