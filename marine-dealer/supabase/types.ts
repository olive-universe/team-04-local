// 마린딜러 DB 모양 설명서 (2026-11-25)
// - 화면(index.html)은 TypeScript를 쓰지 않는다. 이 파일은 "표에 어떤 칸이 있나"를 사람이 읽기 위한 문서다.
// - 실제 정의는 schema.sql → 002-admin-server-score.sql → 003-market-expansion.sql 순서의 SQL이 기준이다.
// - 값의 단위: 선박 가격·예산은 '만 원'(_man), 설비 가격은 '원'(_won).

export type BoatType = 'sail' | 'motor' | 'power' | 'fish' | 'pwc';
export type VesselClass = 'leisure' | 'fishing' | 'charter'; // fishing·charter는 서버가 등록을 막는다 (어선중개업 [확인 필요])
export type Status = 'pending' | 'approved' | 'blocked';      // 검수 대기 / 공개 / 노출 중단 — 공개는 관리자만
export type DealStage = 'inspecting' | 'listed' | 'bidding' | 'escrow' | 'done' | 'closed';
export type Answer = 'no' | 'yes' | 'unk';

/** 선박 매물 (schema.sql + 002 + 003) */
export interface Listing {
  id: string; owner_id: string;
  boat_type: BoatType; name: string; length_ft: number; year: number;
  port: string;                    // 003에서 3곳 제한을 풀었다
  price_man: number;               // 희망가 (만 원)
  d1: Answer; d2: Answer; d3: Answer; d4: Answer; // 판매자 고지 확약 4항
  photo_paths: string[]; photo_hashes: string[];
  risk_client: number; signals: Signal[];          // 화면이 계산한 점수
  risk_server: number | null; signals_server: Signal[]; // 002: 서버가 다시 계산한 점수 (상태는 이것으로 정함)
  shots: string[] | null;          // 002: 필수 사진 7부위 체크
  hash_verified: boolean;          // 004: 서버(Edge Function)에서 사진 지문을 직접 재계산·검증했는지 여부
  status: Status; created_at: string;
  // 003
  vessel_class: VesselClass; tonnage: number | null; fishing_licenses: string[];
  region_sido: string | null; hp: number | null;
  propulsion: 'outboard' | 'inboard' | 'sterndrive' | 'saildrive' | 'jet' | null;
  maker: string | null; deal_stage: DealStage;
}
export interface Signal { p: number; ko: string; en: string }

/** 본인만 보는 개인정보 (schema.sql) — 남에게는 listing_seller_mask()로 "김***"만 */
export interface ListingPrivate { listing_id: string; owner_id: string; reg_owner: string; id_name: string }

/** 입찰 (schema.sql) */
export interface Bid { id: string; listing_id: string; bidder_id: string; amount_man: number; created_at: string }

/** 신뢰 배지 3단계 (003) — 마린딜러 자체 확인 */
export interface Verification {
  listing_id: string; kind: 'docs' | 'site' | 'engine_hull';
  status: 'pending' | 'passed' | 'failed' | 'na';
  checked_by: string | null; checked_at: string | null; note: string;
  report: Record<string, unknown>; // 41항목 결과 (operations-standard.md 1절)
}

/** 설비·기자재 (003) */
export type EquipCategory = 'radio' | 'fishing_gear' | 'deck_mooring' | 'lifesaving' | 'electrical' | 'engine_etc';
export interface EquipmentListing {
  id: string; owner_id: string; category: EquipCategory;
  name: string; spec: string; maker: string; condition: 'new' | 'used';
  price_won: number; region_sido: string | null;
  photo_paths: string[]; photo_hashes: string[];
  checked: boolean;                // '상태 확인' 배지 (관리자만)
  status: Status; created_at: string;
}

/** 맞춤 매물 의뢰 (003) */
export interface BuyRequest {
  id: string; requester_id: string; target: 'vessel' | 'equipment';
  vessel_class: VesselClass; boat_types: BoatType[]; equip_category: EquipCategory | null;
  length_min_ft: number | null; length_max_ft: number | null;
  tonnage_min: number | null; tonnage_max: number | null;
  budget_min_man: number | null; budget_max_man: number | null;
  regions: string[]; note: string;
  status: 'open' | 'matched' | 'closed'; created_at: string;
}

/** 의뢰에 대한 제안 (003) — 공개된 내 매물 하나를 꼭 가리킨다 */
export interface Offer {
  id: string; request_id: string; offerer_id: string;
  listing_id: string | null; equipment_id: string | null;
  price_man: number | null; message: string;
  status: 'sent' | 'accepted' | 'declined'; created_at: string;
}

/** 관리자 기록 (002, 004에서 매물 삭제 후에도 보존) — 003의 배지·단계 변경도 'badge:…', 'stage:…'로 여기에 남는다 */
export interface AdminAction { id: number; listing_id: string | null; listing_ref: string | null; listing_name: string; admin_id: string; from_status: string; to_status: string; note: string; at: string }
