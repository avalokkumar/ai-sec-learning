import type { Metadata } from "next";
import { Suspense } from "react";
import { CertificateView } from "@/components/learn/certificate-view";

export const metadata: Metadata = { title: "Certificate — AI-Native Security" };

export default function CertificatePage() {
  return (
    <Suspense fallback={null}>
      <CertificateView />
    </Suspense>
  );
}
