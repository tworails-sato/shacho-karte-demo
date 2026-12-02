import { notFound } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";

export default function BuchoMockLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <>
      <div className="border-b border-[#F0C6B3] bg-[#FFF3EB] px-4 py-3 text-center text-sm font-bold text-[#C24C19]">
        開発用モック・DB保存なし
        <Link href="/bucho/mock" className="ml-4 underline underline-offset-4">回答画面へ戻る</Link>
      </div>
      {children}
    </>
  );
}
