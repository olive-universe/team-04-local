"use client";

import { useEffect, useState } from "react";

interface MaintenanceRecord {
  id: string;
  date: string;
  engineHours: number;
  category: string;
  summary: string;
  verifiedBy: string;
}

interface VesselMaintenanceLogProps {
  listingId: string;
  initialHours?: number;
}

export function VesselMaintenanceLog({
  listingId,
  initialHours = 500,
}: VesselMaintenanceLogProps) {
  const storageKey = `marine_vessel_logs_${listingId}`;

  const defaultRecords: MaintenanceRecord[] = [
    {
      id: "log-init-1",
      date: "2026-09-14",
      engineHours: Math.max(50, initialHours - 35),
      category: "엔진·구동계 정기정비",
      summary: "엔진오일·오일필터·기어오일 및 워터펌프 임펠러 신품 교체",
      verifiedBy: "인증 마린정비소 확인",
    },
    {
      id: "log-init-2",
      date: "2026-05-20",
      engineHours: Math.max(20, initialHours - 110),
      category: "선저 방오도료·아연판",
      summary: "상가 작업 후 하부 세척, 방오도료 2회 도포 및 희생아연(아노드) 전량 교체",
      verifiedBy: "마리나 상가 작업내역서",
    },
  ];

  const [records, setRecords] = useState<MaintenanceRecord[]>(defaultRecords);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [date, setDate] = useState<string>("2026-11-27");
  const [hours, setHours] = useState<number>(initialHours);
  const [category, setCategory] = useState<string>("엔진·구동계 정기정비");
  const [summary, setSummary] = useState<string>("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRecords(parsed);
        }
      }
    } catch {
      // ignore storage read error
    }
  }, [storageKey]);

  const handleAddRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;

    const newEntry: MaintenanceRecord = {
      id: `log-${Date.now()}`,
      date,
      engineHours: hours,
      category,
      summary: summary.trim(),
      verifiedBy: "판매자·선주 직접 등록",
    };

    const next = [newEntry, ...records];
    setRecords(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore storage write error
    }
    setSummary("");
    setIsAdding(false);
  };

  return (
    <section className="my-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <span className="inline-block rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
            선박 이력 장부 · MARINE LOG
          </span>
          <h3 className="mt-1.5 text-base font-bold text-slate-900">
            선박 정비·상가·검사 누적 이력 ({records.length}건)
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setIsAdding((prev) => !prev)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
        >
          {isAdding ? "입력 닫기" : "+ 정비·운항 이력 추가"}
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAddRecord} className="mt-3 rounded-xl border border-indigo-200 bg-white p-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">정비·검사 일자</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">당시 엔진 가동시간 (h)</label>
              <input
                type="number"
                min={0}
                required
                value={hours}
                onChange={(e) => setHours(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">항목 분류</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              >
                <option value="엔진·구동계 정기정비">엔진·구동계 정기정비</option>
                <option value="선저 방오도료·아연판">선저 방오도료·아연판</option>
                <option value="KOMSA 안전검사·등록">KOMSA 안전검사·등록</option>
                <option value="항해·전장장비 교체">항해·전장장비 교체</option>
              </select>
            </div>
          </div>
          <div className="mt-3">
            <label className="block font-semibold text-slate-700">상세 정비 내역</label>
            <input
              type="text"
              required
              placeholder="예: 연료필터 어셈블리 교체 및 인젝터 클리닝 완료"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
            />
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700"
            >
              이력 장부에 기록 저장
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 space-y-2.5">
        {records.map((rec) => (
          <div
            key={rec.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-slate-500">{rec.date}</span>
                <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">
                  {rec.category}
                </span>
                <span className="text-slate-500">({rec.engineHours.toLocaleString()}h 시점)</span>
              </div>
              <p className="mt-1 font-medium text-slate-900">{rec.summary}</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              {rec.verifiedBy}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
