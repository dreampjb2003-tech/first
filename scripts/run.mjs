// 매일 실행되는 메인 프로그램: 뉴스·유튜브 수집 → AI 요약 → 검증 → 저장 → 카톡 발송
import { collectNews, decodeGoogleNews } from "./lib/news.mjs";
import { sleep } from "./lib/net.mjs";
import { collectYouTube } from "./lib/youtube.mjs";
import { summarizeNews, makeFinal, makeSmartplace, makeSchool } from "./lib/ai.mjs";
import { todayLessons, collectSchool } from "./lib/school.mjs";
import { saveBriefing, getRecentVideoIds, hasStore, getSmartplace, saveSmartplace } from "./lib/store.mjs";
import { kstToday } from "./lib/net.mjs";
import { LESSON_TOPICS, ISANGHAN_CHANNEL } from "./lib/queries.mjs";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const CAT_ORDER = ["local", "trend", "cost", "policy", "platform", "marketing", "industry"];
const args = new Set(process.argv.slice(2));

async function main() {
  const date = kstToday();
  const weekday = WEEK[new Date(date + "T00:00:00Z").getUTCDay()];
  const dayNum = Math.floor(Date.parse(date) / 864e5);
  const lessonTopic = LESSON_TOPICS[dayNum % LESSON_TOPICS.length];
  const issues = [];
  console.log(`▶ ${date} 브리핑 만들기 시작`);

  console.log("1) 뉴스 수집");
  const n = await collectNews();
  issues.push(...n.issues);

  console.log("2) 유튜브 수집");
  const y = await collectYouTube();
  issues.push(...y.issues);
  const yt = y.youtube;

  console.log("2-2) 사업가 수업 자료 찾기 (본질·절대가치·마케팅)");
  const lessons = todayLessons(date);
  const sc = await collectSchool(lessons);
  issues.push(...sc.issues);
  const recentIds = await getRecentVideoIds(date);

  console.log("3) AI 뉴스 해설 + 사업가 수업 (claude -p, sonnet, 동시에)");
  const t1 = Date.now();
  const [cats, schoolAi] = await Promise.all([
    summarizeNews(n.news, date),
    makeSchool({ date, weekday, lessons, materials: sc.materials, isanghan: yt.isanghan, avoidIds: recentIds })
      .catch((e) => { issues.push(`사업가 수업 만들기 실패: ${String(e.message).slice(0, 120)}`); return null; }),
  ]);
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

  console.log("4) AI 종합 브리핑 (핵심 3가지·목표·마케팅·사장 공부)");
  const t2 = Date.now();
  const f = await makeFinal({ date, weekday, picksText, youtube: yt, recentIds, lessonTopic });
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

  // 사업가 수업: AI가 고른 기사·영상을 실제 후보와 맞춰 보고, 기사는 원문 주소로 변환
  const school = [];
  for (const l of lessons) {
    const a = schoolAi?.tracks.find((t) => t.key === l.key);
    if (!a) { if (schoolAi) issues.push(`사업가 수업 '${l.name}' 내용이 빠짐`); continue; }
    const m = sc.materials[l.key];
    const articles = [];
    for (const p of a.articles.slice(0, 2)) {
      const it = m.news[Number(String(p.id).split("-n").pop())];
      if (!it || !String(p.id).startsWith(l.key + "-n")) { issues.push(`수업: 없는 기사 id(${p.id}) 제외`); continue; }
      let url = it.url;
      try { url = await decodeGoogleNews(it.gnLink); } catch {}
      await sleep(400);
      articles.push({ title: it.title, source: it.source, url, takeaway: p.takeaway });
    }
    const vmap = new Map([...m.videos, ...yt.isanghan].map((v) => [v.videoId, v]));
    const videos = a.videos.slice(0, 2).map((p) => {
      const v = vmap.get(p.id);
      if (!v) { issues.push(`수업: 없는 영상(${p.id}) 제외`); return null; }
      return { title: v.title, source: v.channel, url: v.url, videoId: v.videoId, thumbnail: v.thumbnail, takeaway: p.takeaway };
    }).filter(Boolean);
    school.push({
      key: l.key, name: l.name, no: l.no, total: l.total, stage: l.stage, round: l.round, title: l.title,
      oneLine: a.oneLine, concept: a.concept, example: a.example, whyGrow: a.whyGrow,
      todo: a.todo, question: a.question, articles, videos,
    });
  }

  // 스마트플레이스 도우미: 월요일(또는 --smartplace, 또는 7일 넘게 안 만들었으면) 새로 만들고, 아니면 이번 주 것을 그대로
  let smartplace = await getSmartplace().catch(() => null);
  const stale = !smartplace || Date.parse(date) - Date.parse(smartplace.weekOf) >= 7 * 864e5;
  if (weekday === "월" || args.has("--smartplace") || stale) {
    console.log("4-2) AI 스마트플레이스 도우미 (이번 주 소식 글·쿠폰·할 일)");
    try {
      const sp = await makeSmartplace({ date, weekday, picksText });
      smartplace = { weekOf: date, post: sp.post, coupon: sp.coupon, todos: sp.todos.slice(0, 3) };
      await saveSmartplace(smartplace);
    } catch (e) {
      issues.push(`스마트플레이스 도우미 만들기 실패: ${String(e.message).slice(0, 120)}`);
    }
  }

  const briefing = {
    date,
    generatedAt: new Date().toISOString(),
    headline: f.headline.slice(0, 3),
    goalAction: f.goalAction,
    categories: CAT_ORDER.map((k) => ({ key: k, name: n.news[k].name, articles: byKey[k] ?? [] })),
    marketing: { tip: f.marketingTip, videos: mVideos },
    growth: { lesson: { topic: lessonTopic, ...f.lesson }, articles: byKey.growth ?? [], videos: gVideos },
    ...(smartplace ? { smartplace } : {}),
    ...(school.length ? { school } : {}),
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
