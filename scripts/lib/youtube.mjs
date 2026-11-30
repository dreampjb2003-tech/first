// 유튜브 검색 결과 페이지에서 영상 정보 읽기 (키 없음). 실제로 검색된 영상만 후보가 된다.
import { getText, sleep } from "./net.mjs";
import { YT_GENERAL, YT_GROWTH, YT_ISANGHAN, ISANGHAN_CHANNEL } from "./queries.mjs";

function findVideos(node, out) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) { for (const n of node) findVideos(n, out); return; }
  if (node.videoRenderer?.videoId) {
    const v = node.videoRenderer;
    const txt = (o) => o?.simpleText ?? o?.runs?.map((r) => r.text).join("") ?? "";
    out.push({
      videoId: v.videoId,
      title: txt(v.title),
      channel: txt(v.ownerText) || txt(v.longBylineText),
      published: txt(v.publishedTimeText),
      views: txt(v.viewCountText),
      length: txt(v.lengthText),
      url: `https://www.youtube.com/watch?v=${v.videoId}`,
      thumbnail: `https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`,
    });
    return;
  }
  for (const k in node) findVideos(node[k], out);
}

export async function searchYouTube(q) {
  // 유튜브는 가끔 실패하거나 빈 결과를 줘서 최대 3번 시도
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await searchOnce(q);
      if (r.length) return r;
      last = new Error("결과 0건");
    } catch (e) { last = e; }
    await sleep(1500 * (i + 1));
  }
  throw last;
}

async function searchOnce(q) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=ko&gl=KR`;
  const { text } = await getText(url, { headers: { cookie: "CONSENT=YES+1" } }, 30000);
  const m = text.match(/var ytInitialData\s*=\s*(\{.*?\});<\/script>/s) || text.match(/ytInitialData"\]\s*=\s*(\{.*?\});/s);
  if (!m) throw new Error("ytInitialData not found");
  const out = [];
  findVideos(JSON.parse(m[1]), out);
  return out.filter((v) => v.length); // 라이브·쇼츠 일부 제외(길이 없는 것)
}

async function collect(queries, issues, filter = () => true, limit = 25) {
  const map = new Map();
  for (const q of queries) {
    try {
      for (const v of await searchYouTube(q)) if (filter(v) && !map.has(v.videoId)) map.set(v.videoId, v);
    } catch (e) {
      issues.push(`유튜브 검색 실패: ${q} (${e.message})`);
    }
    await sleep(500);
  }
  return [...map.values()].slice(0, limit);
}

export async function collectYouTube(log = console.log) {
  const issues = [];
  const isIsanghan = (v) => v.channel.trim() === ISANGHAN_CHANNEL;
  const isanghan = await collect(YT_ISANGHAN, issues, isIsanghan, 30);
  const general = await collect(YT_GENERAL, issues, (v) => !isIsanghan(v), 25);
  const growth = await collect(YT_GROWTH, issues, (v) => !isIsanghan(v), 15);
  log(`  유튜브 후보: 이상한마케팅 ${isanghan.length} / 일반 ${general.length} / 성장 ${growth.length}`);
  if (!isanghan.length) issues.push("오늘은 '이상한마케팅' 채널 영상이 검색되지 않음 (비워 둠)");
  return { youtube: { isanghan, general, growth }, issues };
}
