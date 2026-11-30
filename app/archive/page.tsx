import Link from "next/link";
import { getArchive } from "@/lib/data";
import { BRIEFING_NAME } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function Archive() {
  const items = await getArchive();
  return (
    <main className="wrap">
      <header className="top">
        <p className="brand">{BRIEFING_NAME}</p>
        <h1>지난 브리핑 모아보기</h1>
      </header>
      <nav className="chips">
        <Link href="/">← 오늘 브리핑</Link>
      </nav>
      {items.length === 0 ? (
        <p className="muted">아직 저장된 브리핑이 없습니다.</p>
      ) : (
        <ul className="archive-list">
          {items.map((it) => (
            <li key={it.date}>
              <Link href={`/b/${it.date}`}>
                <div className="d">{it.date}</div>
                <div className="h">{it.headline[0] ?? ""}</div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
