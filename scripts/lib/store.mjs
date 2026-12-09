// 저장: Vercel Blob(BLOB_READ_WRITE_TOKEN이 있으면) + 항상 out/ 폴더에도 파일로 저장
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hasStore, getJSON, putJSON, P } from "../../lib/blobstore.mjs";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out");
export { hasStore };

async function readHistory() {
  if (hasStore()) return (await getJSON(P.ytHistory).catch(() => null)) ?? [];
  const f = path.join(OUT, "history.json");
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : [];
}

// 최근 7일 추천 영상 기록
export async function getRecentVideoIds(today) {
  const hist = await readHistory();
  const cutoff = new Date(Date.parse(today) - 7 * 864e5).toISOString().slice(0, 10);
  return hist.filter((h) => h.date >= cutoff && h.date < today).flatMap((h) => h.ids);
}

// 이번 주 스마트플레이스 도우미 (저장소 없으면 out/ 폴더)
export async function getSmartplace() {
  if (hasStore()) return await getJSON(P.smartplace).catch(() => null);
  const f = path.join(OUT, "smartplace.json");
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null;
}

export async function saveSmartplace(sp) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(path.join(OUT, "smartplace.json"), JSON.stringify(sp, null, 2));
  if (hasStore()) await putJSON(P.smartplace, sp);
}

export async function saveBriefing(b) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(path.join(OUT, `briefing-${b.date}.json`), JSON.stringify(b, null, 2));

  const ids = [...b.marketing.videos, ...b.growth.videos, ...(b.school ?? []).flatMap((t) => t.videos)].map((v) => v.videoId).filter(Boolean);
  let hist = (await readHistory()).filter((h) => h.date !== b.date);
  hist.push({ date: b.date, ids });
  hist = hist.slice(-30);

  if (!hasStore()) {
    writeFileSync(path.join(OUT, "history.json"), JSON.stringify(hist, null, 2));
    return false;
  }
  await putJSON(P.briefing(b.date), b);
  await putJSON(P.ytHistory, hist);
  const idx = (await getJSON(P.index).catch(() => null)) ?? { latest: "", dates: [] };
  idx.dates = [{ date: b.date, headline: b.headline }, ...idx.dates.filter((d) => d.date !== b.date)]
    .sort((x, y) => y.date.localeCompare(x.date))
    .slice(0, 365);
  idx.latest = idx.dates[0].date;
  await putJSON(P.index, idx);
  return true;
}
