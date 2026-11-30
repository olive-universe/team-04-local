"use client";

import { useEffect, useState } from "react";

interface DealerApplication {
  id: string;
  companyName: string;
  specialty: string;
  portBase: string;
  clearanceCount: string;
  note: string;
  createdAt: string;
}

const DEALER_APP_KEY = "marine_dealer_applications_v1";

export function DealerOnboardingBanner() {
  const [open, setOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [specialty, setSpecialty] = useState("일본 선박 직수입·통관 대행");
  const [portBase, setPortBase] = useState("부산항·경남권");
  const [clearanceCount, setClearanceCount] = useState("연 10척 이상");
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [apps, setApps] = useState<DealerApplication[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DEALER_APP_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setApps(parsed);
      }
    } catch {
      // ignore storage error
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;

    const newApp: DealerApplication = {
      id: `DLR-${Date.now().toString().slice(-5)}`,
      companyName: companyName.trim(),
      specialty,
      portBase,
      clearanceCount,
      note: note.trim(),
      createdAt: new Date().toLocaleDateString("ko-KR"),
    };

    const next = [newApp, ...apps];
    setApps(next);
    try {
      window.localStorage.setItem(DEALER_APP_KEY, JSON.stringify(next));
    } catch {
      // ignore storage error
    }
    setSubmitted(true);
  };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-900 px-5 py-4 text-white shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-blue-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
              파트너 딜러 모집
            </span>
            {apps.length > 0 && (
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                입점 심사 접수됨 ({apps.length}건)
              </span>
            )}
          </div>
          <p className="mt-1 text-sm font-bold">
            일본 직수입·선박 정비·중개 전문 업체이신가요? 검증 배지로 직수입 견적 문의를 받아보세요.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setOpen(true);
          }}
          className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-slate-900 transition hover:bg-blue-50"
        >
          인증 마린딜러 입점 신청 →
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                  인증 마린딜러 파트너십
                </span>
                <h4 className="mt-1 text-base font-bold">검증 딜러 입점 및 배지 심사 신청</h4>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-1 text-sm font-bold text-slate-400 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            {submitted ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <p className="text-sm font-bold text-emerald-800">
                  인증 마린딜러 입점 심사가 접수되었습니다.
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  사업자·통관 실적 확인 후 플랫폼 내 메시지함을 통해 승인 결과와 전용 매물 등록 권한을 안내해 드립니다.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-3 w-full rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white"
                >
                  확인
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700">상호명 (법인/업체명) *</label>
                  <input
                    type="text"
                    required
                    placeholder="예: 부산마린트레이딩"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700">전문 분야</label>
                    <select
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      <option value="일본 선박 직수입·통관 대행">일본 선박 직수입·통관</option>
                      <option value="국내 중고 레저보트·요트 매매">국내 레저보트·요트 매매</option>
                      <option value="선외기·선내기 엔진 전문 정비">엔진·선체 전문 정비</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700">주요 거점 항만</label>
                    <select
                      value={portBase}
                      onChange={(e) => setPortBase(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      <option value="부산항·경남권">부산항·경남권</option>
                      <option value="통영·여수·남해권">통영·여수·남해권</option>
                      <option value="인천·평택·서해권">인천·평택·서해권</option>
                      <option value="강원·포항·동해권">강원·포항·동해권</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700">최근 1년 통관·중개 실적</label>
                  <select
                    value={clearanceCount}
                    onChange={(e) => setClearanceCount(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="연 10척 이상">연 10척 이상</option>
                    <option value="연 5~9척">연 5~9척</option>
                    <option value="연 1~4척 (신규 파트너)">연 1~4척 (신규 파트너)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700">업체 소개 및 보유 파트너십 (관세사·현지 야드 등)</label>
                  <textarea
                    rows={3}
                    placeholder="일본 현지 매입 네트워크, KOMSA 검사 대행 경험 등을 적어주세요. (전화번호 기재 불필요)"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="w-1/3 rounded-xl border border-slate-300 py-2.5 font-bold text-slate-700"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="w-2/3 rounded-xl bg-blue-600 py-2.5 font-bold text-white hover:bg-blue-700"
                  >
                    심사 신청하기
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
