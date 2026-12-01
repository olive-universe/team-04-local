import "server-only";

/**
 * 경량 Rate Limit (메모리 방식).
 * 서버 인스턴스마다 따로 세므로 완벽한 방어는 아니고, 단순 매크로 도배를 막는 1차 방어선임.
 * 서버리스 여러 대로 늘리면 Upstash Redis 같은 공용 저장소로 바꿔야 함.
 */
type Bucket = { hits: number[] };

const buckets = new Map<string, Bucket>();
let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    const newest = bucket.hits[bucket.hits.length - 1] ?? 0;
    if (now - newest > 3_600_000) buckets.delete(key);
  }
}

/** 허용이면 true. windowMs 안에 limit번을 넘기면 false. */
export function checkRateLimit(action: string, userId: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  sweep(now);
  const key = `${action}:${userId}`;
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) {
    buckets.set(key, bucket);
    return false;
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  return true;
}

export const RATE_LIMIT_MESSAGE = "요청이 너무 잦아요. 잠시 뒤에 다시 시도해 주세요.";
