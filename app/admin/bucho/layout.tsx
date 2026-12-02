import type { Metadata } from "next";
import type { ReactNode } from "react";
import BuchoAdminGate from "./AdminGate";

export const metadata: Metadata = { title: "部長カルテ 管理画面", robots: { index: false, follow: false } };

export default function BuchoAdminLayout({ children }: { children: ReactNode }) {
  return <BuchoAdminGate>{children}</BuchoAdminGate>;
}
