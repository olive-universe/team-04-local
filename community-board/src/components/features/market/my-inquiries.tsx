import { MessageSquareText } from "lucide-react";

export type MyInquiryItem = {
  id: string;
  inquiryType: string;
  message: string;
  createdAtLabel: string;
  reply: string | null;
  repliedAtLabel: string | null;
};

/** 내가 이 매물에 보낸 문의와 판매자 답변. 서버에 저장된 내용을 그대로 보여 줌 */
export function MyInquiries({ inquiries }: { inquiries: MyInquiryItem[] }) {
  if (inquiries.length === 0) return null;
  return (
    <section className="my-8 space-y-3 rounded-2xl border border-slate-300 bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-navy">
        <MessageSquareText className="size-5" aria-hidden />내 문의 내역 ({inquiries.length}건)
      </h2>
      <ul className="space-y-3">
        {inquiries.map((q) => (
          <li key={q.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="rounded bg-amber-100 px-2 py-0.5 font-extrabold text-amber-900">{q.inquiryType}</span>
              <span>{q.createdAtLabel}</span>
            </div>
            <p className="mt-2 whitespace-pre-line text-base text-slate-800">{q.message}</p>
            {q.reply ? (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-xs font-bold text-emerald-800">판매자 답변 · {q.repliedAtLabel}</p>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{q.reply}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm font-semibold text-slate-500">아직 답변이 없습니다.</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
