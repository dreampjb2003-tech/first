// 사업가 수업 (본질 강화 · 절대가치 · 마케팅): 오늘 강의 고르기 + 웹에서 자료(기사·영상) 찾기
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { searchNews } from "./news.mjs";
import { searchYouTube } from "./youtube.mjs";
import { sleep } from "./net.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const CURRICULUM = JSON.parse(readFileSync(path.join(ROOT, "lib/curriculum.json"), "utf8"));

// 날짜 → 오늘 몇 번째 강의인지 (lib/school.ts 와 같은 계산)
export function lessonIndex(date) {
  const days = Math.floor((Date.parse(date) - Date.parse(CURRICULUM.startDate)) / 864e5);
  const n = CURRICULUM.tracks[0].lessons.length;
  return { idx: ((days % n) + n) % n, round: Math.floor(Math.max(days, 0) / n) + 1 };
}

export function todayLessons(date) {
  const { idx, round } = lessonIndex(date);
  return CURRICULUM.tracks.map((t) => ({
    key: t.key, name: t.name, goal: t.goal,
    no: idx + 1, total: t.lessons.length, stage: CURRICULUM.stages[idx], round,
    ...t.lessons[idx],
  }));
}

// 과목마다 기사 후보 8개 + 영상 후보 10개 (실제로 검색된 것만 → AI는 이 중에서만 고름)
export async function collectSchool(lessons, log = console.log) {
  const issues = [];
  const out = {};
  for (const l of lessons) {
    let news = [], videos = [];
    try { news = await searchNews(l.news, "30d", 8); } catch (e) { issues.push(`수업 기사 검색 실패: ${l.news} (${e.message})`); }
    await sleep(1200);
    try {
      videos = (await searchYouTube(l.yt)).slice(0, 10);
    } catch (e) { issues.push(`수업 영상 검색 실패: ${l.yt} (${e.message})`); }
    await sleep(500);
    out[l.key] = { news, videos };
    log(`  [${l.name}] ${l.no}강 기사 ${news.length} / 영상 ${videos.length}`);
  }
  return { materials: out, issues };
}
