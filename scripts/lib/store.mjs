// 저장: Upstash Redis(KV_REST_API_URL/TOKEN이 있으면) + 항상 out/ 폴더에도 파일로 저장
import { Redis } from "@upstash/redis";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out");

function redis() {
  const url = process.env.KV_REST_API_URL, token = process.env.KV_REST_API_TOKEN;
  return url && token ? new Redis({ url, token }) : null;
}

export const hasRedis = () => !!redis();

// 최근 7일 추천 영상 기록
export async function getRecentVideoIds(today) {
  const r = redis();
  let hist = [];
  if (r) hist = (await r.get("yt:history")) ?? [];
  else if (existsSync(path.join(OUT, "history.json"))) hist = JSON.parse(readFileSync(path.join(OUT, "history.json"), "utf8"));
  const cutoff = new Date(Date.parse(today) - 7 * 864e5).toISOString().slice(0, 10);
  return hist.filter((h) => h.date >= cutoff && h.date < today).flatMap((h) => h.ids);
}

async function addHistory(date, ids) {
  const r = redis();
  let hist = [];
  if (r) hist = (await r.get("yt:history")) ?? [];
  else if (existsSync(path.join(OUT, "history.json"))) hist = JSON.parse(readFileSync(path.join(OUT, "history.json"), "utf8"));
  hist = hist.filter((h) => h.date !== date);
  hist.push({ date, ids });
  hist = hist.slice(-30);
  if (r) await r.set("yt:history", hist);
  else writeFileSync(path.join(OUT, "history.json"), JSON.stringify(hist, null, 2));
}

export async function saveBriefing(b) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(path.join(OUT, `briefing-${b.date}.json`), JSON.stringify(b, null, 2));
  const ids = [...b.marketing.videos, ...b.growth.videos].map((v) => v.videoId).filter(Boolean);
  await addHistory(b.date, ids);
  const r = redis();
  if (!r) return false;
  await r.set(`briefing:${b.date}`, b);
  await r.set(`briefing:headline:${b.date}`, b.headline);
  await r.zadd("briefing:dates", { score: Number(b.date.replaceAll("-", "")), member: b.date });
  await r.set("briefing:latest", b.date);
  return true;
}
