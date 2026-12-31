"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { parseSavedWordList } from "@/domain/parse";

export function SiteHeader({ refreshKey = 0 }: { refreshKey?: number }) {
  const pathname = usePathname();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/words")
      .then((response) => response.json())
      .then((payload: unknown) => {
        const words = parseSavedWordList(payload);
        if (!cancelled && words !== null) {
          setCount(words.length);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return (
    <header className="site-header">
      <Link className="brand" href="/">
        纸页阅读
      </Link>
      <nav className="nav">
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
          阅读
        </Link>
        <Link href="/book" aria-current={pathname === "/book" ? "page" : undefined}>
          生词本{count === null ? "" : ` · ${count}`}
        </Link>
      </nav>
    </header>
  );
}
