export const REPORT_TARGET_TYPES = ["POST", "COMMENT", "LISTING"] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_REASONS = [
  { value: "SCAM_SUSPECT", label: "사기가 의심돼요" },
  { value: "CONTACT_BYPASS", label: "연락처·외부 링크로 직거래를 유도해요" },
  { value: "FAKE_LISTING", label: "사진·정보가 실제와 달라 보여요" },
  { value: "ABUSE", label: "욕설·광고·도배예요" },
  { value: "OTHER", label: "기타" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export const REPORT_DETAIL_MAX = 300;

export const REPORT_STATUSES = ["OPEN", "REVIEWED", "DISMISSED"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export function isReportTargetType(v: unknown): v is ReportTargetType {
  return typeof v === "string" && (REPORT_TARGET_TYPES as readonly string[]).includes(v);
}

export function isReportReason(v: unknown): v is ReportReason {
  return typeof v === "string" && REPORT_REASONS.some((r) => r.value === v);
}

export function isReportStatus(v: unknown): v is ReportStatus {
  return typeof v === "string" && (REPORT_STATUSES as readonly string[]).includes(v);
}

export function reportReasonLabel(v: string): string {
  return REPORT_REASONS.find((r) => r.value === v)?.label ?? v;
}

export type ReportActionResult = { ok: boolean; message: string };
