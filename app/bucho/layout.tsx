import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import "./series.css";

export const metadata: Metadata = {
  title: "部長カルテ｜36問の経営・マネジメント診断",
  description: "12テーマ・36問で、部長としての現在地とマネジメントの傾向を振り返る診断です。",
  robots: { index: false, follow: false }
};

export default function BuchoLayout({ children }: { children: ReactNode }) {
  const startUrl = process.env.NODE_ENV === "development" ? "/bucho/mock" : "/bucho/assessment";
  return (
    <div className="bucho-series">
      <header className="hd">
        <div className="hd-in">
          <Link href="/bucho" className="hd-logo">
            <Image src="/images/bucho-logo.png" width={2172} height={724} alt="部長カルテ" className="hd-logo-img" priority />
          </Link>
          <nav className="hd-nav" aria-label="部長カルテのメニュー">
            <Link href="/bucho#flow">アセスメントの流れ</Link>
            <Link href="/bucho#feature">特徴</Link>
            <Link href="/bucho#result">結果イメージ</Link>
            <Link href={startUrl} className="hd-cta">診断を始める</Link>
          </nav>
          <Link href={startUrl} className="hd-cta hd-cta-m">診断を始める</Link>
        </div>
      </header>
      {children}
      <footer className="foot">© Two rails ／ 部長カルテ · 社長カルテシリーズ</footer>
    </div>
  );
}
