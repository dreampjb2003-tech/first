"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Material, SchoolTrack } from "@/lib/types";

const ICON: Record<string, string> = { essence: "🔥", value: "⭐", marketing: "📣" };

// 오늘 실천 체크 (휴대폰에 저장: 날짜별)
function useDone(date: string) {
  const key = `school-done-${date}`;
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem(key) || "{}")); } catch {}
  }, [key]);
  const toggle = (k: string) => {
    const next = { ...done, [k]: !done[k] };
    setDone(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  };
  return { done, toggle };
}

function MaterialItem({ m }: { m: Material }) {
  return (
    <a className={m.videoId ? "video" : "mat"} href={m.url} target="_blank" rel="noopener noreferrer">
      {m.videoId && (
        <div className="thumb">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={m.thumbnail || `https://i.ytimg.com/vi/${m.videoId}/mqdefault.jpg`} alt="" loading="lazy" />
        </div>
      )}
      <div className="v-info">
        <span className="v-title">{m.videoId ? "▶ " : "📰 "}{m.title}</span>
        <span className={m.source === "이상한마케팅" ? "v-channel special" : "v-channel"}>{m.source}</span>
        <span className="v-reason">배울 점: {m.takeaway}</span>
      </div>
    </a>
  );
}

export default function School({ tracks, date }: { tracks: SchoolTrack[]; date: string }) {
  const { done, toggle } = useDone(date);
  const count = tracks.filter((t) => done[t.key]).length;
  return (
    <section id="school">
      <h2 className="section-title">사업가 수업 · 오늘의 3과목</h2>
      <p className="muted small">
        본질이 좋아야 평판이 쌓이고, 평판이 있어야 마케팅이 통합니다. 매일 한 강씩, 오늘 실천까지 해 보세요.
      </p>

      <div className="card progress">
        <div className="progress-top">
          <b>오늘 실천 {count} / {tracks.length}</b>
          <Link href="/school" className="small">전체 수업 순서 보기 →</Link>
        </div>
        <div className="bar"><span style={{ width: `${(count / Math.max(tracks.length, 1)) * 100}%` }} /></div>
        <ul className="checks">
          {tracks.map((t) => (
            <li key={t.key}>
              <label>
                <input type="checkbox" checked={!!done[t.key]} onChange={() => toggle(t.key)} />
                <span className={done[t.key] ? "done" : ""}>{ICON[t.key] ?? "•"} {t.todo.title}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      {tracks.map((t) => (
        <details key={t.key} className={`card track track-${t.key}`} open={t.key === "essence"}>
          <summary>
            <span className="eyebrow">
              {ICON[t.key] ?? "•"} {t.name} · {t.no}/{t.total}강 · {t.stage}
              {t.round > 1 ? ` · ${t.round}회차 복습` : ""}
            </span>
            <span className="card-title">{t.title}</span>
            <span className="muted small">{t.oneLine}</span>
          </summary>
          <div className="a-body">
            <h4>개념 배우기</h4>
            <p>{t.concept}</p>
            <div className="callout impact">
              <h4>도화원기에 적용하면</h4>
              <p>{t.example}</p>
            </div>
            <p className="muted small" style={{ marginTop: 10 }}>📈 사업을 키우려면: {t.whyGrow}</p>
            <div className="callout todo">
              <h4>오늘 실천 · {t.todo.title}</h4>
              <ol className="steps">
                {t.todo.steps.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
              <label className="done-check">
                <input type="checkbox" checked={!!done[t.key]} onChange={() => toggle(t.key)} /> 했어요
              </label>
            </div>
            <div className="callout question">
              <h4>💭 오늘 밤 스스로 답해 보기</h4>
              <p>{t.question}</p>
            </div>
            {(t.videos.length > 0 || t.articles.length > 0) && (
              <>
                <h4>오늘의 자료 (웹에서 찾음)</h4>
                {t.videos.map((m, i) => <MaterialItem key={"v" + i} m={m} />)}
                {t.articles.map((m, i) => <MaterialItem key={"a" + i} m={m} />)}
              </>
            )}
          </div>
        </details>
      ))}
    </section>
  );
}
