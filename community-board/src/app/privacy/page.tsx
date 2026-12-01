import type { Metadata } from "next";
import { LegalPlaceholder } from "@/components/features/legal-placeholder";

export const metadata: Metadata = { title: "개인정보 처리 안내" };

export default function PrivacyPage() {
  return <LegalPlaceholder title="개인정보 처리 안내" />;
}
