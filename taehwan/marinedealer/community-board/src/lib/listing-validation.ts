import { inspectAndMaskContact } from "@/lib/contact-guard";

type ListingInput = {
  title: string;
  description: string;
  engineHours: number;
  priceManwon: number;
  /** 등록할 때만 검사 (수정에서는 바꾸지 않음) */
  modelYear?: number;
  lengthFt?: number;
  manufacturer?: string;
  engineSpec?: string;
  marinaLocation?: string;
};

const SHORT_FIELD_MAX = 100;

/**
 * 매물 입력값 서버 검증 (등록·수정 공용). 문제가 있으면 안내 문구를, 없으면 null을 돌려줌.
 * 화면에서 한 번 걸러도 서버 액션은 직접 호출될 수 있으므로 여기서 다시 확인함.
 */
export function validateListingInput(i: ListingInput): string | null {
  if (i.title.length > 120 || i.description.length > 5000) {
    return "제목 또는 상세 설명 길이가 허용 범위를 초과했습니다.";
  }

  const shortFields = [i.manufacturer, i.engineSpec, i.marinaLocation];
  if (shortFields.some((v) => v !== undefined && v.length > SHORT_FIELD_MAX)) {
    return `제조사, 엔진 제원, 계류 지역은 각각 ${SHORT_FIELD_MAX}자 이하로 입력해 주세요.`;
  }

  const yearBad = i.modelYear !== undefined && (!Number.isFinite(i.modelYear) || i.modelYear < 1950 || i.modelYear > 2027);
  const lengthBad = i.lengthFt !== undefined && (!Number.isFinite(i.lengthFt) || i.lengthFt < 8 || i.lengthFt > 150);
  if (
    yearBad ||
    lengthBad ||
    !Number.isFinite(i.engineHours) ||
    i.engineHours < 0 ||
    i.engineHours > 100000 ||
    !Number.isFinite(i.priceManwon) ||
    i.priceManwon <= 0 ||
    i.priceManwon > 500000
  ) {
    return "연식, 길이, 가동시간 또는 희망가 입력값을 다시 확인해 주세요.";
  }

  const checks = [i.title, i.description, i.manufacturer, i.engineSpec, i.marinaLocation]
    .filter((v): v is string => typeof v === "string")
    .map((v) => inspectAndMaskContact(v));
  const blocked = checks.find((c) => c.blocked);
  if (blocked) {
    return blocked.reason ?? "매물 정보에는 직거래 연락처나 외부 링크를 포함할 수 없습니다.";
  }

  return null;
}
