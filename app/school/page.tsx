import Link from "next/link";
import { BRIEFING_NAME } from "@/lib/config";
import { CURRICULUM, lessonIndex, kstToday } from "@/lib/school";

export const dynamic = "force-dynamic";

const ICON: Record<string, string> = { essence: "🔥", value: "⭐", marketing: "📣" };

// 사업가 수업 전체 순서 (3과목 × 12강) — 오늘 강의 표시
export default function SchoolMap() {
  const { idx, round, started } = lessonIndex(kstToday());
  return (
    <main className="wrap">
      <header className="top">
        <p className="brand">{BRIEFING_NAME}</p>
        <h1>사업가 수업 전체 순서</h1>
        <p className="muted small">
          매일 과목마다 1강씩. 12강을 마치면 처음부터 복습하고, 자료는 매번 새로 찾아 드립니다.
          {started ? ` 지금 ${round}회차입니다.` : ` ${CURRICULUM.startDate}부터 시작합니다.`}
        </p>
      </header>
      <nav className="chips">
        <Link href="/">← 오늘 브리핑</Link>
      </nav>
      <div className="card lesson">
        <p><b>왜 이 순서인가요?</b></p>
        <p className="small">
          ① <b>본질</b>(요리·손님 경험)이 좋아야 → ② <b>절대가치</b>(리뷰·입소문·평판)가 쌓이고 → ③ <b>마케팅</b>을 했을 때 손님이 믿고 옵니다.
          세 과목을 같이 키우는 것이 가게를 넘어 &lsquo;사업&rsquo;을 키우는 길입니다.
        </p>
      </div>
      {CURRICULUM.tracks.map((t) => (
        <section key={t.key} className={`card track-${t.key}`}>
          <h2 className="card-title">{ICON[t.key]} {t.name}</h2>
          <p className="muted small">{t.goal}</p>
          <ul className="roadmap">
            {t.lessons.map((l, i) => (
              <li key={i}>
                <span className="n">{i + 1}강</span>
                <span className={started && i === idx ? "now" : started && i < idx && round === 1 ? "past" : ""}>
                  {l.title}
                  {started && i === idx && " ← 오늘"}
                  <span className="stage" style={{ display: "block" }}>{CURRICULUM.stages[i]}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
