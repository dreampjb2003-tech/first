"use client";
// 오늘의 콘텐츠: 플랫폼별 게시물 초안 + [복사] 버튼 + 앱 바로가기
import { useState } from "react";
import type { Content } from "@/lib/types";

type Tab = "blog" | "place" | "daangn" | "video" | "youtube";
const TABS: { key: Tab; name: string }[] = [
  { key: "blog", name: "네이버 블로그" },
  { key: "place", name: "플레이스 소식" },
  { key: "daangn", name: "당근" },
  { key: "video", name: "릴스·쇼츠" },
  { key: "youtube", name: "유튜브" },
];

const tagLine = (tags: string[]) => tags.map((t) => "#" + t.replace(/^#/, "").replace(/\s+/g, "")).join(" ");

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 일부 휴대폰 브라우저용 예비 방법
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

function CopyBtn({ label, text }: { label: string; text: string }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  return (
    <button
      type="button"
      className={`copy-btn ${state}`}
      onClick={async () => {
        setState((await copyText(text)) ? "ok" : "fail");
        setTimeout(() => setState("idle"), 2000);
      }}
    >
      {state === "ok" ? "복사됐어요 ✓" : state === "fail" ? "복사 실패, 길게 눌러 복사" : label}
    </button>
  );
}

function OpenLink({ href, label }: { href: string; label: string }) {
  return (
    <a className="open-link" href={href} target="_blank" rel="noopener noreferrer">
      {label} ↗
    </a>
  );
}

export default function ContentStudio({ c }: { c: Content }) {
  const [tab, setTab] = useState<Tab>("blog");
  const blogText = `${c.blog.body}\n\n${tagLine(c.blog.tags)}`;
  const daangnText = `${c.daangn.title}\n\n${c.daangn.body}`;
  const igText = `${c.shortVideo.caption}\n\n${tagLine(c.shortVideo.hashtags)}`;
  const ytText = `${c.youtube.description}\n\n${tagLine(c.youtube.tags)}`;

  return (
    <div className="card studio">
      <p className="eyebrow">
        주제 · {c.theme}
        {c.hookStyle && <> · 후킹: {c.hookStyle}</>}
      </p>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? "tab on" : "tab"}
            onClick={() => setTab(t.key)}
          >
            {t.name}
          </button>
        ))}
      </div>

      {tab === "blog" && (
        <div className="post">
          <h4>제목</h4>
          <p className="post-title">{c.blog.title}</p>
          <CopyBtn label="제목 복사" text={c.blog.title} />
          <h4>본문 + 태그</h4>
          <pre className="post-body">{blogText}</pre>
          <div className="row">
            <CopyBtn label="본문 복사" text={blogText} />
            <OpenLink href="https://m.blog.naver.com" label="블로그 열기" />
          </div>
          <p className="muted small">[사진: …] 자리에 사장님 사진을 넣고 그 줄은 지워 주세요.</p>
        </div>
      )}

      {tab === "place" && (
        <div className="post">
          <pre className="post-body">{c.place.body}</pre>
          <div className="row">
            <CopyBtn label="소식 복사" text={c.place.body} />
            <OpenLink href="https://new.smartplace.naver.com" label="스마트플레이스 열기" />
          </div>
        </div>
      )}

      {tab === "daangn" && (
        <div className="post">
          <pre className="post-body">{daangnText}</pre>
          <div className="row">
            <CopyBtn label="소식 복사" text={daangnText} />
            <OpenLink href="https://business.daangn.com" label="당근 비즈프로필 열기" />
          </div>
        </div>
      )}

      {tab === "video" && (
        <div className="post">
          <h4>첫 2초 큰 자막</h4>
          <p className="post-title">{c.shortVideo.hook}</p>
          {c.shortVideo.hookOptions && c.shortVideo.hookOptions.length > 1 && (
            <p className="muted small">
              다른 후보: {c.shortVideo.hookOptions.filter((h) => h !== c.shortVideo.hook).join(" / ")}
            </p>
          )}
          <h4>찍을 장면 (15~30초)</h4>
          <ol className="steps">
            {c.shortVideo.scenes.map((s, i) => (
              <li key={i}>
                {s.shot}
                <span className="scene-text">자막: {s.text}</span>
              </li>
            ))}
          </ol>
          <h4>인스타 글 + 해시태그</h4>
          <pre className="post-body">{igText}</pre>
          <div className="row">
            <CopyBtn label="인스타 글 복사" text={igText} />
            <OpenLink href="https://www.instagram.com" label="인스타 열기" />
          </div>
        </div>
      )}

      {tab === "youtube" && (
        <div className="post">
          <h4>제목</h4>
          <p className="post-title">{c.youtube.title}</p>
          <CopyBtn label="제목 복사" text={c.youtube.title} />
          <h4>설명 + 태그</h4>
          <pre className="post-body">{ytText}</pre>
          <div className="row">
            <CopyBtn label="설명 복사" text={ytText} />
            <OpenLink href="https://studio.youtube.com" label="유튜브 스튜디오 열기" />
          </div>
          <p className="muted small">영상은 &lsquo;릴스·쇼츠&rsquo; 탭 대본으로 찍은 것을 같이 올리면 됩니다.</p>
        </div>
      )}
    </div>
  );
}
