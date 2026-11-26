import { Suspense } from "react";
import type { Metadata } from "next";
import { NewPostForm } from "@/components/features/board/new-post-form";
import { isBoardCategory } from "@/types/board";

export const metadata: Metadata = { title: "새 글 쓰기" };

async function FormWithDefault({ searchParams }: { searchParams: PageProps<"/board/new">["searchParams"] }) {
  const { c } = await searchParams;
  const raw = Array.isArray(c) ? c[0] : c;
  return <NewPostForm defaultCategory={isBoardCategory(raw) ? raw : "general"} />;
}

export default function NewPostPage(props: PageProps<"/board/new">) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6">
      <h1 className="mb-4 text-xl font-bold text-navy sm:text-2xl">새 글 쓰기</h1>
      <Suspense fallback={null}>
        <FormWithDefault searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
