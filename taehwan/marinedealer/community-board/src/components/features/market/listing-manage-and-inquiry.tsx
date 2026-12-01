"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Inbox,
  MessageSquarePlus,
  Phone,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteMarketListing,
  submitMarketInquiry,
  updateMarketListingStatus,
  type InquiryFeedback,
} from "@/app/actions/market-manage";

export type MarketInquiryItem = {
  id: string;
  senderName: string;
  senderPhone: string;
  inquiryType: string;
  message: string;
  createdAtLabel: string;
};

type Props = {
  listingId: string;
  status: string;
  canManage: boolean;
  defaultSenderName?: string;
  defaultSenderPhone?: string;
  inquiries: MarketInquiryItem[];
};

const STATUS_OPTIONS = [
  { value: "AVAILABLE", label: "판매중", activeClass: "bg-emerald-700 text-white border-emerald-700" },
  { value: "RESERVED", label: "예약중", activeClass: "bg-amber-500 text-navy border-amber-500" },
  { value: "SOLD", label: "판매완료", activeClass: "bg-slate-700 text-white border-slate-700" },
] as const;

export function ListingManageAndInquiry({
  listingId,
  status,
  canManage,
  defaultSenderName = "",
  defaultSenderPhone = "",
  inquiries,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [inquiryState, inquiryAction, inquiryPending] = useActionState<InquiryFeedback, FormData>(
    submitMarketInquiry,
    null,
  );

  function handleStatusChange(nextStatus: string) {
    if (nextStatus === status) return;
    startTransition(async () => {
      const res = await updateMarketListingStatus(listingId, nextStatus);
      if (res.ok) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  }

  function handleDelete() {
    if (!window.confirm("정말 이 매물을 삭제하시겠습니까? 삭제 후에는 복구할 수 없습니다.")) return;
    startTransition(async () => {
      const res = await deleteMarketListing(listingId);
      if (res.ok) {
        toast.success(res.message);
        router.push("/market");
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* 1. 판매자 본인 · 관리자 전용 매물 상태 변경 및 접수된 문의함 */}
      {canManage && (
        <section className="rounded-2xl border-2 border-navy/30 bg-[#FAF9F6] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-md bg-navy px-2.5 py-1 text-xs font-extrabold text-amber-300">
                <ShieldCheck className="size-3.5" aria-hidden />
                판매자 · 운영자 관리 패널
              </span>
              <h2 className="mt-1.5 text-xl font-extrabold text-navy">매물 판매 상태 변경 및 접수 문의함</h2>
            </div>

            <button
              type="button"
              disabled={pending}
              onClick={handleDelete}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-4 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="size-4" aria-hidden />
              <span>매물 삭제</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 text-sm font-extrabold text-slate-700">현재 거래 상태:</span>
            {STATUS_OPTIONS.map((opt) => {
              const isCurrent = status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={pending}
                  onClick={() => handleStatusChange(opt.value)}
                  className={`min-h-[48px] rounded-xl border px-5 text-base font-extrabold transition-colors ${
                    isCurrent
                      ? opt.activeClass
                      : "border-slate-300 bg-white text-slate-800 hover:border-navy"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* 접수된 구매·시운전 문의 내역 */}
          <div className="rounded-xl border border-slate-300 bg-white p-4 space-y-3">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-navy">
              <Inbox className="size-5 text-amber-600" aria-hidden />
              <span>접수된 구매 · 시운전 문의 ({inquiries.length}건)</span>
            </h3>

            {inquiries.length === 0 ? (
              <p className="py-4 text-sm text-slate-600">
                아직 접수된 구매 문의가 없습니다. 구매자가 아래 양식으로 문의를 남기면 이 곳에 바로 표시됩니다.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {inquiries.map((item) => (
                  <li key={item.id} className="py-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-900">
                          {item.inquiryType}
                        </span>
                        <span className="text-base font-extrabold text-navy">{item.senderName}</span>
                        <a
                          href={`tel:${item.senderPhone}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1 text-xs font-bold text-white"
                        >
                          <Phone className="size-3" />
                          {item.senderPhone}
                        </a>
                      </div>
                      <span className="text-xs font-medium text-slate-500">{item.createdAtLabel}</span>
                    </div>
                    <p className="whitespace-pre-line text-base text-slate-800">{item.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* 2. 구매자용 시운전 · 매수 문의 접수 폼 */}
      <section className="rounded-2xl border border-slate-300 bg-white p-6 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="size-6 text-navy" aria-hidden />
            <h2 className="text-xl font-extrabold text-navy">판매자에게 시운전 · 구매 문의 남기기</h2>
          </div>

          {status === "SOLD" ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-200 px-3 py-1 text-sm font-extrabold text-slate-800">
              <CheckCircle2 className="size-4" />
              판매완료된 매물입니다
            </span>
          ) : status === "RESERVED" ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1 text-sm font-extrabold text-amber-900">
              <Clock className="size-4" />
              현재 예약중 (대기 문의 가능)
            </span>
          ) : null}
        </div>

        <p className="mb-5 text-base text-slate-700">
          입력하신 연락처와 문의 내용은 <strong>매물 등록자(판매자)와 운영자만 확인</strong>할 수 있으며 일반 회원에게는 공개되지 않습니다.
        </p>

        <form action={inquiryAction} className="space-y-4">
          <input type="hidden" name="listingId" value={listingId} />

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="senderName" className="mb-1.5 block text-sm font-extrabold text-navy">
                문의자 성함 / 닉네임
              </label>
              <input
                id="senderName"
                name="senderName"
                required
                defaultValue={defaultSenderName}
                placeholder="예: 김선주 (부산)"
                className="min-h-[50px] w-full rounded-xl border border-slate-300 px-4 text-base text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="senderPhone" className="mb-1.5 block text-sm font-extrabold text-navy">
                회신받으실 연락처
              </label>
              <input
                id="senderPhone"
                name="senderPhone"
                type="tel"
                required
                defaultValue={defaultSenderPhone}
                placeholder="예: 010-1234-5678"
                className="min-h-[50px] w-full rounded-xl border border-slate-300 px-4 text-base text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="inquiryType" className="mb-1.5 block text-sm font-extrabold text-navy">
                문의 항목
              </label>
              <select
                id="inquiryType"
                name="inquiryType"
                className="min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-4 text-base font-bold text-slate-900"
              >
                <option value="시운전 · 실물 확인 문의">시운전 · 실물 확인 문의</option>
                <option value="등록원부 · 검사서류 확인">등록원부 · 검사서류 확인</option>
                <option value="가격 · 계류장 승계 협의">가격 · 계류장 승계 협의</option>
                <option value="탁송 · 트레일러 인수 문의">탁송 · 트레일러 인수 문의</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="message" className="mb-1.5 block text-sm font-extrabold text-navy">
              문의 내용
            </label>
            <textarea
              id="message"
              name="message"
              required
              rows={3}
              placeholder="예: 이번 주 토요일 오전 마리나 방문해서 엔진 시동 및 하부 상태 확인이 가능할까요?"
              className="w-full rounded-xl border border-slate-300 p-4 text-base text-slate-900"
            />
          </div>

          {inquiryState && (
            <p
              role="status"
              className={`rounded-xl px-4 py-3 text-base font-bold ${
                inquiryState.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
              }`}
            >
              {inquiryState.message}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={inquiryPending || status === "SOLD"}
              className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-navy px-7 text-base font-extrabold text-white hover:opacity-95 disabled:opacity-50"
            >
              {inquiryPending
                ? "전달 중…"
                : status === "SOLD"
                  ? "판매가 완료된 매물입니다"
                  : "판매자에게 문의 보내기"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
