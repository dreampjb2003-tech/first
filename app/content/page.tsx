import Link from "next/link";
import ContentStudio from "@/components/ContentStudio";
import { BRIEFING_NAME } from "@/lib/config";
import { CONTENT_SETS } from "@/lib/content-sets";
import { getLatest } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = { title: "콘텐츠 · 도화원기" };

export default async function ContentPage() {
  const b = await getLatest().catch(() => null);
  const daily = b && !b.isSample && b.content ? { ...b.content, date: b.date } : null;
  const sets = [...(daily ? [{ ...daily, note: "오늘 아침 브리핑과 함께 AI가 자동으로 쓴 글" }] : []), ...CONTENT_SETS];

  return (
    <main className="wrap">
      <header className="top">
        <p className="brand">{BRIEFING_NAME}</p>
        <h1>콘텐츠</h1>
        <p className="muted small">플랫폼 탭을 고르고 [복사] → 앱 열기 → 붙여넣기 하세요.</p>
      </header>
      <nav className="chips">
        <Link href="/">← 오늘 브리핑</Link>
        {sets.map((s, i) => (
          <a key={i} href={`#set-${i}`}>
            {s.date.slice(5).replace("-", "/")}
          </a>
        ))}
      </nav>
      {sets.map((s, i) => (
        <section key={i} id={`set-${i}`} className="content-set">
          <h2 className="section-title">{s.date}</h2>
          {s.note && <p className="muted small content-help">{s.note}</p>}
          <ContentStudio c={s} />
        </section>
      ))}
      <p className="muted small">
        네이버 블로그·플레이스·당근은 자동 게시 기능이 없어 복사해서 붙여넣는 방식입니다. 셀링포인트 문서에 있는 사실만 썼습니다.
      </p>
    </main>
  );
}
