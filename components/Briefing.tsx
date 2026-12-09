import Link from "next/link";
import type { Article, Briefing, SmartPlace, StepCard, Video } from "@/lib/types";
import CopyButton from "./CopyButton";
import School from "./School";
import { BRIEFING_NAME, CHANNELS, TOOLS } from "@/lib/config";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

function formatDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const w = WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y}년 ${m}월 ${d}일 (${w})`;
}

function shortDate(iso: string) {
  const t = new Date(iso);
  if (isNaN(t.getTime())) return "";
  const k = new Date(t.getTime() + 9 * 3600 * 1000);
  return `${k.getUTCMonth() + 1}/${k.getUTCDate()}`;
}

function ArticleItem({ a }: { a: Article }) {
  return (
    <details className="article">
      <summary>
        <span className="a-title">{a.title}</span>
        <span className="a-meta">
          {a.source}
          {shortDate(a.publishedAt) && ` · ${shortDate(a.publishedAt)}`}
        </span>
      </summary>
      <div className="a-body">
        <p>{a.summary}</p>
        {a.keyPoints.length > 0 && (
          <>
            <h4>핵심 포인트</h4>
            <ul>
              {a.keyPoints.map((k, i) => (
                <li key={i}>{k}</li>
              ))}
            </ul>
          </>
        )}
        <div className="callout impact">
          <h4>사장님께 미치는 영향</h4>
          <p>{a.impact}</p>
        </div>
        <div className="callout todo">
          <h4>오늘 해볼 일</h4>
          <p>{a.todo}</p>
        </div>
        <a className="source-link" href={a.url} target="_blank" rel="noopener noreferrer">
          원문 보기 ↗
        </a>
      </div>
    </details>
  );
}

function Steps({ card }: { card: StepCard }) {
  return (
    <>
      <h3 className="card-title">{card.title}</h3>
      <p className="muted">{card.why}</p>
      <ol className="steps">
        {card.steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
    </>
  );
}

function VideoItem({ v }: { v: Video }) {
  const special = v.channel === "이상한마케팅";
  return (
    <a className="video" href={v.url} target="_blank" rel="noopener noreferrer">
      <div className="thumb">
        {v.videoId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`} alt="" loading="lazy" />
        ) : (
          <span className="play">▶</span>
        )}
      </div>
      <div className="v-info">
        <span className="v-title">{v.title}</span>
        <span className={special ? "v-channel special" : "v-channel"}>{v.channel}</span>
        <span className="v-reason">{v.reason}</span>
      </div>
    </a>
  );
}

function SmartPlaceSection({ sp }: { sp: SmartPlace }) {
  const [, m, d] = sp.weekOf.split("-").map(Number);
  const postText = `${sp.post.title}\n\n${sp.post.body}`;
  return (
    <section id="smartplace">
      <h2 className="section-title">스마트플레이스 도우미</h2>
      <p className="muted small">{m}월 {d}일에 만든 이번 주 내용입니다. 매주 월요일에 새로 바뀝니다.</p>
      <div className="card sp-post">
        <p className="eyebrow">① 이번 주 소식 글 · 복사해서 붙여넣기만 하세요</p>
        <h3 className="card-title">{sp.post.title}</h3>
        <p className="sp-body">{sp.post.body}</p>
        <CopyButton text={postText} />
        <div className="callout todo">
          <h4>📷 같이 올릴 사진</h4>
          <p>{sp.post.photo}</p>
        </div>
        <details className="howto">
          <summary>소식 올리는 방법 (처음이면 눌러 보세요)</summary>
          <ol className="steps">
            <li>위의 <b>📋 글 복사하기</b>를 누릅니다.</li>
            <li>휴대폰에서 <b>네이버 스마트플레이스</b> 앱을 열고 <b>도화원기 김포본점</b>을 누릅니다.</li>
            <li><b>소식</b> 메뉴 → <b>새 소식 쓰기</b>(또는 <b>+</b>)를 누릅니다.</li>
            <li>글 칸을 길게 눌러 <b>붙여넣기</b>하고, 사진을 1장 이상 넣은 뒤 <b>등록</b>을 누릅니다.</li>
          </ol>
        </details>
      </div>
      <div className="card">
        <p className="eyebrow">② 이번 주 쿠폰 아이디어</p>
        <h3 className="card-title">🎟 {sp.coupon.name}</h3>
        <p><b>조건:</b> {sp.coupon.condition}</p>
        <p className="muted">{sp.coupon.why}</p>
        <p className="muted small">쿠폰은 사장님이 정해서 직접 만드세요. 서비스 메뉴·조건은 바꿔도 됩니다.</p>
      </div>
      <a className="btn" href="/reply" style={{ textAlign: "center", fontSize: 17 }}>✍️ 리뷰 답글 도우미 열기</a>
      <div className="card">
        <p className="eyebrow">③ 이번 주 스마트플레이스 할 일</p>
        {sp.todos.map((t, i) => (
          <details key={i} className="article" open={i === 0}>
            <summary>
              <span className="a-title">
                {i + 1}. {t.title}
              </span>
            </summary>
            <div className="a-body">
              <p className="muted">{t.why}</p>
              <ol className="steps">
                {t.steps.map((s, j) => (
                  <li key={j}>{s}</li>
                ))}
              </ol>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function BriefingView({ b }: { b: Briefing }) {
  const newsCount = b.categories.reduce((n, c) => n + c.articles.length, 0);
  return (
    <main className="wrap">
      <header className="top">
        <p className="brand">{BRIEFING_NAME}</p>
        <h1>{formatDate(b.date)}</h1>
        <p className="muted small">장소를 고른 사람이 칭찬받는 중식요리주점</p>
      </header>

      {b.isSample && <div className="sample-banner">화면 확인용 샘플 데이터입니다</div>}

      <nav className="chips" aria-label="바로가기">
        <a href="#summary">요약</a>
        {b.school && <a href="#school">사업가 수업</a>}
        <a href="#news">뉴스 {newsCount}</a>
        {b.smartplace && <a href="#smartplace">스마트플레이스</a>}
        <a href="#marketing">마케팅</a>
        <a href="#growth">사장님 성장</a>
        <Link href="/archive">지난 브리핑</Link>
      </nav>

      <section id="summary" className="card hero">
        <h2>오늘의 핵심 3가지</h2>
        <ol className="headline">
          {b.headline.map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ol>
      </section>

      <section className="card goal">
        <p className="eyebrow">월 5,000만 원 목표 · 오늘의 한 수</p>
        <Steps card={b.goalAction} />
      </section>

      {b.school && b.school.length > 0 && <School tracks={b.school} date={b.date} />}

      {b.smartplace && <SmartPlaceSection sp={b.smartplace} />}

      <section id="news">
        <h2 className="section-title">분야별 뉴스</h2>
        <nav className="chips sub">
          {b.categories
            .filter((c) => c.articles.length > 0)
            .map((c) => (
              <a key={c.key} href={`#cat-${c.key}`}>
                {c.name}
              </a>
            ))}
        </nav>
        {b.categories.map((c) => (
          <div key={c.key} id={`cat-${c.key}`} className="card cat">
            <h3 className="cat-name">
              {c.name} <span className="count">{c.articles.length}</span>
            </h3>
            {c.articles.length === 0 ? (
              <p className="muted small">오늘은 관련 기사가 없습니다.</p>
            ) : (
              c.articles.map((a, i) => <ArticleItem key={i} a={a} />)
            )}
          </div>
        ))}
      </section>

      <section id="marketing">
        <h2 className="section-title">마케팅</h2>
        <div className="card">
          <p className="eyebrow">오늘의 마케팅 팁</p>
          <Steps card={b.marketing.tip} />
        </div>
        <div className="card">
          <h3 className="card-title">추천 영상</h3>
          {b.marketing.videos.map((v, i) => (
            <VideoItem key={i} v={v} />
          ))}
        </div>
        <div className="card">
          <h3 className="card-title">참고할 채널</h3>
          <ul className="links">
            {CHANNELS.map((c) => (
              <li key={c.url}>
                <a href={c.url} target="_blank" rel="noopener noreferrer">
                  {c.name} ↗
                </a>
                <span className="muted small">{c.why}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3 className="card-title">사장님 필수 도구</h3>
          <ul className="links grid">
            {TOOLS.map((t) => (
              <li key={t.url}>
                <a href={t.url} target="_blank" rel="noopener noreferrer">
                  {t.name} ↗
                </a>
                <span className="muted small">{t.desc}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="growth">
        <h2 className="section-title">사장님 성장</h2>
        <div className="card lesson">
          <p className="eyebrow">오늘의 사장 공부 · {b.growth.lesson.topic}</p>
          <h3 className="card-title">{b.growth.lesson.title}</h3>
          <p>{b.growth.lesson.body}</p>
          <h4>도화원기에 적용하기</h4>
          <ol className="steps">
            {b.growth.lesson.apply.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
        {b.growth.articles.length > 0 && (
          <div className="card cat">
            <h3 className="cat-name">
              경영·성장 뉴스 <span className="count">{b.growth.articles.length}</span>
            </h3>
            {b.growth.articles.map((a, i) => (
              <ArticleItem key={i} a={a} />
            ))}
          </div>
        )}
        {b.growth.videos.length > 0 && (
          <div className="card">
            <h3 className="card-title">성장 추천 영상</h3>
            {b.growth.videos.map((v, i) => (
              <VideoItem key={i} v={v} />
            ))}
          </div>
        )}
      </section>

      {b.issues.length > 0 && (
        <details className="issues">
          <summary>수집 중 문제 {b.issues.length}건</summary>
          <ul>
            {b.issues.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </details>
      )}

      <footer className="foot">
        <Link href="/archive" className="btn">지난 브리핑 모아보기</Link>
        <p className="muted small">
          뉴스는 AI 요약이며 원문 링크로 확인하세요. 기사에 없는 숫자는 쓰지 않습니다.
        </p>
      </footer>
    </main>
  );
}
