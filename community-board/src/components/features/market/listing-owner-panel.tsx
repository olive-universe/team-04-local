"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteMarketListing, updateMarketListing, updateMarketListingStatus } from "@/app/actions/market-manage";
import { inspectAndMaskContact } from "@/lib/contact-guard";

type Props = {
  listingId: string;
  status: string;
  isAdmin: boolean;
  initial: {
    title: string;
    description: string;
    priceManwon: number;
    engineHours: number;
    marinaLocation: string;
  };
};

const STATUS_OPTIONS = [
  { value: "AVAILABLE", label: "판매중", activeClass: "bg-emerald-700 text-white border-emerald-700" },
  { value: "RESERVED", label: "예약중", activeClass: "bg-amber-500 text-navy border-amber-500" },
  { value: "SOLD", label: "판매완료", activeClass: "bg-slate-700 text-white border-slate-700" },
] as const;

/** 매물 등록자·관리자에게만 보이는 관리 패널: 상태 변경, 정보 수정, 삭제 */
export function ListingOwnerPanel({ listingId, status, isAdmin, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [price, setPrice] = useState(String(initial.priceManwon));
  const [hours, setHours] = useState(String(initial.engineHours));
  const [location, setLocation] = useState(initial.marinaLocation);

  const locked = status === "SOLD" && !isAdmin;
  const contactIssue = [title, description, location]
    .map((v) => inspectAndMaskContact(v))
    .find((c) => c.blocked);

  function run(action: () => Promise<{ ok: boolean; message: string }>, onOk?: () => void) {
    startTransition(async () => {
      const res = await action();
      if (res.ok) {
        toast.success(res.message);
        onOk?.();
      } else {
        toast.error(res.message);
      }
    });
  }

  function changeStatus(next: string) {
    if (next === status) return;
    run(() => updateMarketListingStatus(listingId, next), () => router.refresh());
  }

  function save() {
    run(
      () =>
        updateMarketListing(listingId, {
          title,
          description,
          marinaLocation: location,
          priceManwon: Number(price),
          engineHours: Number(hours),
        }),
      () => {
        setEditing(false);
        router.refresh();
      },
    );
  }

  function remove() {
    run(
      () => deleteMarketListing(listingId),
      () => {
        router.push("/market");
        router.refresh();
      },
    );
  }

  return (
    <section className="my-8 space-y-4 rounded-2xl border-2 border-navy/30 bg-[#FAF9F6] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-md bg-navy px-2.5 py-1 text-xs font-extrabold text-amber-300">
            <ShieldCheck className="size-3.5" aria-hidden />
            {isAdmin ? "운영자 관리" : "판매자 관리"}
          </span>
          <h2 className="mt-1.5 text-lg font-extrabold text-navy">내 매물 관리</h2>
        </div>
      </div>

      {/* 거래 상태 */}
      <div>
        <p className="mb-2 text-sm font-extrabold text-slate-700">거래 상태</p>
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              disabled={pending || (locked && opt.value !== status)}
              onClick={() => changeStatus(opt.value)}
              className={`min-h-[48px] rounded-xl border px-5 text-base font-extrabold disabled:opacity-50 ${
                status === opt.value ? opt.activeClass : "border-slate-300 bg-white text-slate-800 hover:border-navy"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {status === "SOLD" && !isAdmin && (
          <p className="mt-2 text-sm text-slate-600">
            판매완료된 매물은 상태를 되돌리거나 수정할 수 없습니다. 바꿔야 한다면 운영자에게 문의해 주세요.
          </p>
        )}
      </div>

      {/* 정보 수정 */}
      <div className="space-y-3">
        {!editing ? (
          <button
            type="button"
            disabled={locked}
            onClick={() => setEditing(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:border-navy disabled:opacity-50"
          >
            <Pencil className="size-4" aria-hidden />
            가격·설명 수정하기
          </button>
        ) : (
          <div className="space-y-3 rounded-xl border border-slate-300 bg-white p-4">
            <label className="block text-sm font-bold text-navy">
              매물 제목
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-base font-normal text-slate-900"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-sm font-bold text-navy">
                희망 가격 (만원)
                <input
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  inputMode="numeric"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-base font-normal text-slate-900"
                />
              </label>
              <label className="block text-sm font-bold text-navy">
                엔진 가동시간 (시간)
                <input
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  inputMode="numeric"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-base font-normal text-slate-900"
                />
              </label>
              <label className="block text-sm font-bold text-navy">
                계류 지역
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={100}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-base font-normal text-slate-900"
                />
              </label>
            </div>
            <label className="block text-sm font-bold text-navy">
              상세 설명
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                maxLength={5000}
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-base font-normal text-slate-900"
              />
            </label>
            {contactIssue && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">
                {contactIssue.reason}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={pending || Boolean(contactIssue)}
                onClick={save}
                className="min-h-[44px] rounded-lg bg-navy px-5 text-sm font-bold text-white disabled:opacity-50"
              >
                {pending ? "저장 중…" : "수정 저장"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 삭제 (브라우저 확인창 대신 화면 안에서 한 번 더 확인) */}
      <div className="border-t border-slate-200 pt-4">
        {!confirmDelete ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirmDelete(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-4 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="size-4" aria-hidden />
            매물 삭제
          </button>
        ) : (
          <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-bold text-red-800">
              정말 삭제할까요? 매물과 받은 문의, 올린 사진이 모두 지워지고 복구할 수 없습니다.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={remove}
                className="min-h-[44px] rounded-lg bg-red-700 px-5 text-sm font-bold text-white disabled:opacity-50"
              >
                {pending ? "삭제 중…" : "네, 삭제합니다"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700"
              >
                취소
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
