"use client";

import { useState, useTransition } from "react";
import { submitMarketInquiry, type InquiryFeedback } from "@/app/actions/market-manage";
import { inspectAndMaskContact } from "@/lib/contact-guard";

interface SafeMarketInquiryBoxProps {
  listingId: string;
  listingTitle: string;
  dealerName?: string;
}

interface InquiryMessage {
  id: string;
  sender: "buyer" | "dealer";
  senderLabel: string;
  text: string;
  timestamp: string;
}

const QUICK_PROMPTS = [
  "현지 시운전 및 엔진 냉간 시동 영상 요청드립니다.",
  "한·일 FTA 원산지증명서(관세 0% 적용) 발급 가능한 선박인가요?",
  "선체 하부(선저) 상가 점검 사진과 해수 펌프 교체 이력 확인 부탁드립니다.",
  "국내 입항 후 KOMSA 임시항해·안전검사 대행 포함 견적이 궁금합니다.",
];

const INQUIRY_TYPES = [
  "시운전 · 실물 확인 문의",
  "일본 직수입 · 통관/관세 견적",
  "선박 검사 · 서류 확인",
  "에스크로 · 결제 절차 문의",
];

export function SafeMarketInquiryBox({
  listingId,
  listingTitle,
  dealerName = "인증 마린딜러 담당자",
}: SafeMarketInquiryBoxProps) {
  const [messages, setMessages] = useState<InquiryMessage[]>([
    {
      id: "welcome-1",
      sender: "dealer",
      senderLabel: dealerName,
      text: `안녕하세요. '${listingTitle}' 전담 수입·검수팀입니다. 원가 시뮬레이션 조건, 현지 실사 영상, 통관 일정 등 궁금한 점을 남겨주시면 서버에 기록되는 안전 문의로 접수됩니다.`,
      timestamp: "안내 메시지",
    },
  ]);
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [inquiryType, setInquiryType] = useState(INQUIRY_TYPES[0]);
  const [draft, setDraft] = useState("");
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<InquiryFeedback>(null);
  const [isPending, startTransition] = useTransition();

  const validateTextField = (val: string, fallbackReason: string): string | null => {
    const res = inspectAndMaskContact(val);
    return res.blocked ? res.reason ?? fallbackReason : null;
  };

  const handleDraftChange = (val: string) => {
    setDraft(val);
    setFeedback(null);
    setBlockedReason(validateTextField(val, "외부 연락처 또는 외부 링크는 입력할 수 없습니다."));
  };

  const handleNameChange = (val: string) => {
    setSenderName(val);
    setFeedback(null);
    setBlockedReason(validateTextField(val, "작성자 이름에 연락처나 외부 링크를 넣을 수 없습니다."));
  };

  const sendMessage = (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;

    const nameViolation = validateTextField(
      senderName,
      "작성자 이름에 연락처나 외부 링크를 넣을 수 없습니다.",
    );
    if (nameViolation) {
      setBlockedReason(nameViolation);
      return;
    }

    const msgViolation = validateTextField(
      trimmed,
      "외부 연락처 또는 외부 링크는 입력할 수 없습니다.",
    );
    if (msgViolation) {
      setBlockedReason(msgViolation);
      return;
    }

    const formData = new FormData();
    formData.set("listingId", listingId);
    formData.set("senderName", senderName.trim() || "문의자");
    formData.set("senderPhone", senderPhone.trim());
    formData.set("inquiryType", inquiryType);
    formData.set("message", trimmed);

    startTransition(async () => {
      const result = await submitMarketInquiry(null, formData);
      setFeedback(result);

      if (result?.ok) {
        const now = new Date();
        const timeLabel = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

        const buyerMsg: InquiryMessage = {
          id: `msg-${Date.now()}`,
          sender: "buyer",
          senderLabel: senderName.trim() || "내 문의",
          text: `[${inquiryType}] ${trimmed}`,
          timestamp: timeLabel,
        };

        setMessages((prev) => [...prev, buyerMsg]);
        setDraft("");
        setBlockedReason(null);
        window.dispatchEvent(new Event("marine-activity-updated"));
      }
    });
  };

  return (
    <section className="my-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
              SAFE MESSAGE
            </span>
            <h3 className="text-base font-extrabold text-slate-900">
              플랫폼 내 1:1 전담 수입·매물 문의
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            모든 협의 내용과 견적 조건은 분쟁 보호를 위해 서버에 기록되며 외부 연락처는 서버·클라이언트 이중 차단됩니다.
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
          서버 검증 + 외부 연락처 차단 작동 중
        </span>
      </div>

      {/* 대화 스레드 영역 */}
      <div className="mt-4 max-h-72 space-y-3 overflow-y-auto rounded-xl bg-slate-50/90 p-4">
        {messages.map((m) => {
          const isBuyer = m.sender === "buyer";
          return (
            <div
              key={m.id}
              className={`flex flex-col ${isBuyer ? "items-end" : "items-start"}`}
            >
              <div className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className="font-bold text-slate-700">{m.senderLabel}</span>
                <span>·</span>
                <span>{m.timestamp}</span>
              </div>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs ${
                  isBuyer
                    ? "bg-blue-600 font-medium text-white"
                    : "border border-slate-200/80 bg-white text-slate-800"
                }`}
              >
                {m.text}
              </div>
            </div>
          );
        })}
      </div>

      {/* 원클릭 전문 질문 칩 */}
      <div className="mt-4">
        <p className="mb-2 text-[11px] font-bold text-slate-500">빠른 전문 질문 선택</p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleDraftChange(q)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-[11px] font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              + {q}
            </button>
          ))}
        </div>
      </div>

      {/* 입력 폼 & 실시간 차단 경고 */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(draft);
        }}
        className="mt-4 space-y-3"
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={senderName}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="성함 또는 닉네임 (2자 이상)"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
          <input
            type="tel"
            value={senderPhone}
            onChange={(e) => {
              setSenderPhone(e.target.value);
              setFeedback(null);
            }}
            placeholder="회신용 휴대폰 번호 (마스킹 저장)"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
          <select
            value={inquiryType}
            onChange={(e) => setInquiryType(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            {INQUIRY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {blockedReason && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            ⚠️ {blockedReason}
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              feedback.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {feedback.message}
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={draft}
            onChange={(e) => handleDraftChange(e.target.value)}
            placeholder="선박 상태, 현지 실사 일정, 통관 조건 등을 입력하세요 (연락처·외부 링크 입력 불가)"
            className={`flex-1 rounded-xl border px-4 py-2.5 text-xs outline-none transition ${
              blockedReason
                ? "border-rose-400 bg-rose-50/40 text-rose-900 focus:ring-2 focus:ring-rose-200"
                : "border-slate-300 bg-white text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            }`}
          />
          <button
            type="submit"
            disabled={isPending || !draft.trim() || Boolean(blockedReason)}
            className="shrink-0 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isPending ? "전송 중..." : "안전 메시지 전송"}
          </button>
        </div>
      </form>
    </section>
  );
}
