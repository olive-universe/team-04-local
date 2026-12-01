import type { Metadata } from "next";
import { LegalPlaceholder } from "@/components/features/legal-placeholder";

export const metadata: Metadata = { title: "이용약관" };

export default function TermsPage() {
  return <LegalPlaceholder title="이용약관" />;
}
