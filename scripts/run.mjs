// 매일 실행되는 메인 프로그램: 뉴스·유튜브 수집 → AI 요약 → 검증 → 저장 → 카톡 발송
import { collectNews, decodeGoogleNews } from "./lib/news.mjs";
import { sleep } from "./lib/net.mjs";
import { collectYouTube } from "./lib/youtube.mjs";
import { summarizeNews, makeFinal, makeContent } from "./lib/ai.mjs";
import { saveBriefing, getRecentVideoIds, hasStore } from "./lib/store.mjs";
import { kstToday } from "./lib/net.mjs";
import { LESSON_TOPICS, ISANGHAN_CHANNEL, CONTENT_THEMES, HOOK_STYLES } from "./lib/queries.mjs";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const CAT_ORDER = ["local", "trend", "cost", "policy", "platform", "marketing", "industry"];
const args = new Set(process.argv.slice(2));

async function main() {
  const date = kstToday();
  const weekday = WEEK[new Date(date + "T00:00:00Z").getUTCDay()];
  const dayNum = Math.floor(Date.parse(date) / 864e5);
  const lessonTopic = LESSON_TOPICS[dayNum % LESSON_TOPICS.length];
  const theme = CONTENT_THEMES[dayNum % CONTENT_THEMES.length];
  const hookStyle = HOOK_STYLES[dayNum % HOOK_STYLES.length]; // 주제(8개)와 주기(7개)가 달라 매일 조합이 바뀜
  const issues = [];
  console.log(`▶ ${date} 브리핑 만들기 시작`);

  // 키 확인: 비어 있으면 2분 넘게 수집한 뒤에야 실패하므로 처음에 바로 알려줌
  const need = ["CLAUDE_CODE_OAUTH_TOKEN", "BLOB_READ_WRITE_TOKEN"];
  if (!args.has("--no-kakao")) need.push("KAKAO_REST_API_KEY");
  const missing = need.filter((k) => !process.env[k]?.trim());
  if (missing.length && process.env.GITHUB_ACTIONS) {
    throw new Error(
      `GitHub Secrets에 키가 없습니다: ${missing.join(", ")}\n` +
        "   → 저장소 Settings → Secrets and variables → Actions → New repository secret 에서 등록하세요."
    );
  }

  console.log("1) 뉴스 수집");
  const n = await collectNews();
  issues.push(...n.issues);

  console.log("2) 유튜브 수집");
  const y = await collectYouTube();
  issues.push(...y.issues);
  const yt = y.youtube;

  console.log("3) AI 뉴스 해설 (claude -p, sonnet)");
  const t1 = Date.now();
  const cats = await summarizeNews(n.news, date);
  console.log(`   ${Math.round((Date.now() - t1) / 1000)}초`);

  // AI가 고른 id를 실제 후보와 맞춰 본다 (원문 링크·제목은 프로그램이 넣음 → 지어낸 링크 없음)
  const byKey = {};
  for (const c of cats) {
    const src = n.news[c.key];
    if (!src) continue;
    const used = new Set();
    byKey[c.key] = c.picks
      .map((p) => {
        const idx = Number(String(p.id).split("-").pop());
        const it = src.items[idx];
        if (!it || !String(p.id).startsWith(c.key + "-") || used.has(idx)) {
          issues.push(`AI가 없는 기사 id(${p.id})를 골라 제외함`);
          return null;
        }
        used.add(idx);
        return {
          title: it.title, source: it.source, publishedAt: it.publishedAt, url: it.url,
          summary: p.summary, keyPoints: p.keyPoints.slice(0, 4), impact: p.impact, todo: p.todo,
        };
      })
      .filter(Boolean)
      .slice(0, 3);
  }

  // AI가 고른 기사 중 아직 구글 뉴스 주소인 것은 원문 주소로 변환
  for (const arr of Object.values(byKey)) {
    for (const a of arr) {
      if (!a.url.includes("news.google.com")) continue;
      try { a.url = await decodeGoogleNews(a.url); } catch { issues.push(`원문 주소 변환 실패(구글 뉴스 주소로 연결): ${a.title.slice(0, 30)}`); }
      await sleep(500);
    }
  }

  const picksText = Object.entries(byKey)
    .flatMap(([k, arr]) => arr.map((a) => `- [${n.news[k].name}] ${a.title}\n  영향: ${a.impact}\n  할 일: ${a.todo}`))
    .join("\n");

  console.log("4) AI 종합 브리핑 (핵심 3가지·목표·마케팅·사장 공부) + 오늘의 콘텐츠");
  const recentIds = await getRecentVideoIds(date);
  const t2 = Date.now();
  // 콘텐츠는 실패해도 브리핑은 그대로 보냄
  const [f, content] = await Promise.all([
    makeFinal({ date, weekday, picksText, youtube: yt, recentIds, lessonTopic }),
    makeContent({ date, weekday, theme, hookStyle })
      .then((c) => ({ theme, hookStyle: hookStyle.split(":")[0], ...c }))
      .catch((e) => { issues.push(`오늘의 콘텐츠 만들기 실패: ${e.message.slice(0, 120)}`); return undefined; }),
  ]);
  console.log(`   ${Math.round((Date.now() - t2) / 1000)}초`);

  // 영상 검증: 실제 검색된 영상만
  const all = new Map([...yt.isanghan, ...yt.general, ...yt.growth].map((v) => [v.videoId, v]));
  const toVideo = (p) => {
    const v = all.get(p.videoId);
    if (!v) { issues.push(`AI가 목록에 없는 영상(${p.videoId})을 골라 제외함`); return null; }
    return { title: v.title, channel: v.channel, url: v.url, videoId: v.videoId, thumbnail: v.thumbnail, reason: p.reason };
  };
  const seenV = new Set();
  const uniq = (v) => v && !seenV.has(v.videoId) && seenV.add(v.videoId);
  let mVideos = f.marketingVideos.map(toVideo).filter(uniq);
  const gVideos = f.growthVideos.map(toVideo).filter(uniq).slice(0, 2);

  // 이상한마케팅 영상 1개 꼭 넣기 (AI가 빠뜨려도 프로그램이 보충)
  if (!mVideos.some((v) => v.channel === ISANGHAN_CHANNEL)) {
    const recent = new Set(recentIds);
    const cand = yt.isanghan.filter((v) => !seenV.has(v.videoId));
    const pick = cand.find((v) => !recent.has(v.videoId)) ?? cand[0];
    if (pick) {
      seenV.add(pick.videoId);
      mVideos.unshift({ title: pick.title, channel: pick.channel, url: pick.url, videoId: pick.videoId, thumbnail: pick.thumbnail, reason: "자영업 사장님 눈높이의 실전 마케팅 채널 '이상한마케팅'의 영상입니다." });
      issues.push("AI가 이상한마케팅 영상을 빠뜨려 프로그램이 1개 보충함");
    } else {
      issues.push("이상한마케팅 영상 후보가 없어 비워 둠");
    }
  }
  // 이상한마케팅 영상을 맨 앞으로, 총 3개
  mVideos.sort((a, b) => (b.channel === ISANGHAN_CHANNEL) - (a.channel === ISANGHAN_CHANNEL));
  mVideos = mVideos.slice(0, 3);
  if (mVideos.length < 3) issues.push(`추천 영상이 ${mVideos.length}개뿐`);

  const briefing = {
    date,
    generatedAt: new Date().toISOString(),
    headline: f.headline.slice(0, 3),
    goalAction: f.goalAction,
    categories: CAT_ORDER.map((k) => ({ key: k, name: n.news[k].name, articles: byKey[k] ?? [] })),
    marketing: { tip: f.marketingTip, videos: mVideos },
    growth: { lesson: { topic: lessonTopic, ...f.lesson }, articles: byKey.growth ?? [], videos: gVideos },
    content,
    issues,
  };

  console.log("5) 저장");
  const saved = await saveBriefing(briefing);
  console.log(saved ? "   Vercel Blob + out/ 폴더에 저장" : "   out/ 폴더에만 저장 (저장소 연결 정보 없음)");

  if (!args.has("--no-kakao")) {
    try {
      const { sendBriefing } = await import("./lib/kakao.mjs");
      await sendBriefing(briefing);
    } catch (e) {
      console.log("   카톡 발송 건너뜀/실패:", e.message);
      if (hasStore()) process.exitCode = 1;
    }
  }
  console.log(`✔ 완료. 기사 ${briefing.categories.reduce((s, c) => s + c.articles.length, 0) + briefing.growth.articles.length}건, 문제 ${issues.length}건`);
  issues.forEach((s) => console.log("   - " + s));
}

main().catch((e) => {
  console.error("✖ 실패:", e.message);
  process.exit(1);
});
