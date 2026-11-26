export const VESSEL_TYPES = [
  { id: "yacht", label: "크루저 · 요트", hint: "캐빈형 세일·파워 요트" },
  { id: "powerboat", label: "레저 · 파워보트", hint: "하우스보트·보우라이더·콤비" },
  { id: "fishing", label: "낚시 · 피싱보트", hint: "워크어라운드·선외기 낚시선" },
  { id: "jetski", label: "제트스키 · PWC", hint: "씨두·야마하·가와사키 수상오토바이" },
  { id: "outboard", label: "선외기 · 항해장비", hint: "단품 엔진·어탐기·트레일러" },
] as const;

export type VesselTypeId = (typeof VESSEL_TYPES)[number]["id"];

export function isVesselType(value: unknown): value is VesselTypeId {
  return VESSEL_TYPES.some((v) => v.id === value);
}

export function vesselTypeLabel(id: string): string {
  return VESSEL_TYPES.find((v) => v.id === id)?.label ?? "레저 · 파워보트";
}

export const LISTING_MAX_IMAGES = 8;

export type MarketListingCardItem = {
  id: string;
  title: string;
  vesselType: string;
  manufacturer: string;
  modelYear: number;
  lengthFt: number;
  engineSpec: string;
  engineHours: number;
  marinaLocation: string;
  priceManwon: number;
  sellerType: string;
  hasRegistryDoc: boolean;
  hasInspectionDoc: boolean;
  hasTrailer: boolean;
  imageUrls: string[];
  description: string;
  status: string;
  createdAt: string;
  isSample?: boolean;
  author: {
    nickname: string;
    isVerifiedDealer: boolean;
    companyName: string | null;
    dealerSpecialty: string | null;
  };
};

export type CreateListingState =
  | { ok: true }
  | { ok: false; message: string }
  | null;

export function formatManwon(manwon: number): string {
  if (manwon <= 0) return "가격 협의";
  const eok = Math.floor(manwon / 10000);
  const rest = manwon % 10000;
  if (eok > 0 && rest > 0) return `${eok}억 ${rest.toLocaleString("ko-KR")}만원`;
  if (eok > 0) return `${eok}억원`;
  return `${manwon.toLocaleString("ko-KR")}만원`;
}

function makeMarineBlueprintSvg(title: string, subtitle: string, accent: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0B192C"/>
        <stop offset="100%" stop-color="#1E3A5F"/>
      </linearGradient>
    </defs>
    <rect width="960" height="600" fill="url(#bg)"/>
    <circle cx="800" cy="120" r="180" fill="${accent}" fill-opacity="0.12"/>
    <path d="M120 430 Q300 400 480 430 T840 430" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.55"/>
    <path d="M160 465 Q330 440 500 465 T820 465" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-opacity="0.25"/>
    <path d="M230 385 L680 385 L745 335 L580 335 L535 280 L345 280 L295 335 L210 335 Z" fill="none" stroke="#FFFFFF" stroke-width="4"/>
    <text x="64" y="96" fill="${accent}" font-family="sans-serif" font-size="22" font-weight="700">MARINE DEALER · VERIFIED SPECIFICATION</text>
    <text x="64" y="152" fill="#FFFFFF" font-family="sans-serif" font-size="38" font-weight="800">${title}</text>
    <text x="64" y="198" fill="#CBD5E1" font-family="sans-serif" font-size="24" font-weight="600">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const CURATED_SAMPLE_LISTINGS: MarketListingCardItem[] = [
  {
    id: "sample-1",
    title: "베네토 안타레스 8 (Beneteau Antares 8) · 풀옵션 패밀리 크루저",
    vesselType: "yacht",
    manufacturer: "베네토 (Beneteau)",
    modelYear: 2021,
    lengthFt: 27,
    engineSpec: "야마하 F250 DETX (250마력)",
    engineHours: 310,
    marinaLocation: "부산 수영만 요트경기장",
    priceManwon: 14800,
    sellerType: "dealer",
    hasRegistryDoc: true,
    hasInspectionDoc: true,
    hasTrailer: false,
    imageUrls: [
      makeMarineBlueprintSvg("BENETEAU ANTARES 8", "2021년식 · 27ft · 부산 수영만 계류", "#FBBF24"),
      makeMarineBlueprintSvg("YAMAHA F250 DETX · 310 HR", "정기 소모품 교환 및 컴퓨터 진단 완료", "#38BDF8"),
    ],
    description:
      "정식 수입 신조 출고 후 수영만 육상·해상 정기 관리 차량입니다. 바우스러스터, 로랑스 12인치 어탐기, 선실 에어컨 및 온수 보일러가 모두 정상 작동합니다. 등록원부상 압류·저당 내역 전혀 없습니다.",
    status: "AVAILABLE",
    createdAt: new Date().toISOString(),
    isSample: true,
    author: {
      nickname: "해운대마린",
      isVerifiedDealer: true,
      companyName: "부산마린브로커리지",
      dealerSpecialty: "수입 크루저·검수",
    },
  },
  {
    id: "sample-2",
    title: "야마하 SR-X24 피싱보트 · 선외기 150마력 정품 정비 완료",
    vesselType: "fishing",
    manufacturer: "야마하 (Yamaha)",
    modelYear: 2019,
    lengthFt: 24,
    engineSpec: "야마하 F150 (150마력)",
    engineHours: 480,
    marinaLocation: "경남 통영 마리나",
    priceManwon: 5600,
    sellerType: "private",
    hasRegistryDoc: true,
    hasInspectionDoc: true,
    hasTrailer: true,
    imageUrls: [
      makeMarineBlueprintSvg("YAMAHA SR-X24 FISHING", "2019년식 · 24ft · 트레일러 포함", "#34D399"),
    ],
    description:
      "개인 선주 직거래 매물입니다. 이번 시즌 임펠러·기어오일·아노드 교환을 마쳤으며 전용 트레일러를 포함해 인도합니다. 통영 마리나에서 언제든 시운전 가능합니다.",
    status: "AVAILABLE",
    createdAt: new Date().toISOString(),
    isSample: true,
    author: {
      nickname: "한려수도선주",
      isVerifiedDealer: false,
      companyName: null,
      dealerSpecialty: null,
    },
  },
  {
    id: "sample-3",
    title: "씨두 GTX 리미티드 300 (Sea-Doo GTX Limited 300) · 무사고",
    vesselType: "jetski",
    manufacturer: "씨두 (Sea-Doo)",
    modelYear: 2022,
    lengthFt: 11,
    engineSpec: "로탁스 1630 ACE (300마력)",
    engineHours: 78,
    marinaLocation: "경기 화성 전곡항",
    priceManwon: 2350,
    sellerType: "dealer",
    hasRegistryDoc: true,
    hasInspectionDoc: true,
    hasTrailer: true,
    imageUrls: [
      makeMarineBlueprintSvg("SEA-DOO GTX LIMITED 300", "2022년식 · 78시간 · 전곡항 보관", "#FBBF24"),
    ],
    description:
      "담수 70% 운행, 매 운행 후 담수 플러싱 및 방청 코팅 관리된 특A급 매물입니다. 정품 트레일러 및 순정 커버 포함이며 검사증서 유효기간 넉넉합니다.",
    status: "AVAILABLE",
    createdAt: new Date().toISOString(),
    isSample: true,
    author: {
      nickname: "서해마린테크",
      isVerifiedDealer: true,
      companyName: "전곡마린서비스",
      dealerSpecialty: "제트스키·엔진정비",
    },
  },
];
