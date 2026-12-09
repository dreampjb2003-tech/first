// 구글 뉴스 RSS 수집 → 거르기 → 중복 제거 → 원문 주소 변환 → 본문 일부 읽기(AI 요약용, 저장 안 함)
import { getText, decodeEntities, sleep } from "./net.mjs";
import { NEWS_QUERIES } from "./queries.mjs";

const MAX_PER_CAT = 20; // AI에게 넘기는 분야별 후보 수
const BODY_PER_CAT = 6; // 본문까지 읽어 올 상위 기사 수
const BLOCK_SOURCE = /블로그|blog|tistory|vietnam\.vn|laodong|youtube/i;
const BLOCK_HOST = /\.vn$|blog\.naver\.com|tistory\.com|brunch\.co\.kr|youtube\.com/i;

function rssUrl(q, when = "2d") {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:" + when)}&hl=ko&gl=KR&ceid=KR:ko`;
}

// 구글이 잠깐 막을 때(429/503)를 대비해 기다렸다가 최대 4번 시도
async function getWithRetry(url, opts) {
  let last;
  for (let i = 0; i < 4; i++) {
    try { return await getText(url, opts); } catch (e) { last = e; }
    await sleep([3000, 8000, 20000, 0][i]);
  }
  throw last;
}

function parseItems(xml) {
  return [...xml.matchAll(/<item>(.*?)<\/item>/gs)].map((m) => {
    const it = m[1];
    const get = (tag) => decodeEntities(it.match(new RegExp(`<${tag}[^>]*>(.*?)</${tag}>`, "s"))?.[1] ?? "").trim();
    const sourceUrl = it.match(/<source url="([^"]+)"/)?.[1] ?? "";
    const source = get("source");
    let title = get("title");
    if (source && title.endsWith(" - " + source)) title = title.slice(0, -(source.length + 3));
    return { title, gnLink: get("link"), publishedAt: new Date(get("pubDate")).toISOString(), source, sourceUrl };
  });
}

// 사업가 수업용: 한 검색어로 기간을 넓혀(기본 30일) 기사 후보 찾기. 블로그·해외 제외.
export async function searchNews(q, when = "30d", limit = 8) {
  const items = parseItems((await getWithRetry(rssUrl(q, when))).text);
  const seen = new Set();
  const out = [];
  for (const it of items) {
    let host = "";
    try { host = new URL(it.sourceUrl).hostname; } catch {}
    if (BLOCK_SOURCE.test(it.source) || BLOCK_HOST.test(host)) continue;
    const k = norm(it.title);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push({ ...it, url: it.gnLink });
    if (out.length >= limit) break;
  }
  return out;
}

const norm = (t) => t.replace(/\[[^\]]*\]|\([^)]*\)|[^가-힣a-zA-Z0-9]/g, "").slice(0, 18);

export async function decodeGoogleNews(gnLink) {
  const id = new URL(gnLink).pathname.split("/").pop();
  const page = (await getWithRetry(`https://news.google.com/rss/articles/${id}`)).text;
  const sg = page.match(/data-n-a-sg="([^"]+)"/)?.[1];
  const ts = page.match(/data-n-a-ts="([^"]+)"/)?.[1];
  if (!sg || !ts) throw new Error("decode params missing");
  const inner = ["garturlreq", [["X", "X", ["X", "X"], null, null, 1, 1, "US:en", null, 1, null, null, null, null, null, 0, 1], "X", "X", 1, [1, 1, 1], 1, 1, null, 0, 0, null, 0], id, +ts, sg];
  const body = "f.req=" + encodeURIComponent(JSON.stringify([[["Fbv4je", JSON.stringify(inner)]]]));
  const r = await getWithRetry("https://news.google.com/_/DotsSplashUi/data/batchexecute", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body,
  });
  const arr = JSON.parse(r.text.split("\n\n")[1]);
  const url = JSON.parse(arr[0][2])[1];
  if (!/^https?:\/\//.test(url)) throw new Error("decode failed");
  return url;
}

function extractText(html) {
  const meta = html.match(/<meta[^>]+(?:property|name)="(?:og:description|description)"[^>]+content="([^"]*)"/i)?.[1] ?? "";
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<(header|footer|nav|aside)[\s\S]*?<\/\1>/gi, " ");
  const area = cleaned.match(/<article[\s\S]*?<\/article>/i)?.[0] ?? cleaned;
  const paras = [...area.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => decodeEntities(m[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 30);
  let text = paras.join(" ");
  if (text.length < 200) {
    text = decodeEntities(area.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  }
  return (decodeEntities(meta) + " " + text).trim().slice(0, 1800);
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; await fn(items[k], k); }
  }));
}

export async function collectNews(log = console.log) {
  const issues = [];
  const seen = new Set();
  const result = {};
  for (const [key, cat] of Object.entries(NEWS_QUERIES)) {
    const list = [];
    for (const q of cat.q) {
      try {
        const items = parseItems((await getWithRetry(rssUrl(q))).text);
        for (const it of items) {
          let host = "";
          try { host = new URL(it.sourceUrl).hostname; } catch {}
          if (BLOCK_SOURCE.test(it.source) || BLOCK_HOST.test(host)) continue;
          const k = norm(it.title);
          if (!k || seen.has(k)) continue;
          seen.add(k);
          list.push({ ...it, query: q });
        }
      } catch (e) {
        issues.push(`뉴스 검색 실패: ${q} (${e.message})`);
      }
      await sleep(1200);
    }
    list.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    // 검색어별로 골고루 섞기 (한 검색어가 20건을 다 차지하지 않게)
    const byQ = cat.q.map((q) => list.filter((x) => x.query === q));
    const mixed = [];
    while (mixed.length < MAX_PER_CAT && byQ.some((a) => a.length)) {
      for (const a of byQ) if (a.length && mixed.length < MAX_PER_CAT) mixed.push(a.shift());
    }
    if (mixed.length < 3) issues.push(`'${cat.name}' 분야 기사가 ${mixed.length}건뿐 (검색어 점검 필요)`);
    result[key] = { name: cat.name, items: mixed };
    log(`  [${cat.name}] 후보 ${mixed.length}건`);
  }

  // 원문 주소 변환 + 본문 일부 읽기 (분야별 상위 몇 건)
  const targets = Object.values(result).flatMap((c) => c.items.slice(0, BODY_PER_CAT));
  let decoded = 0, bodies = 0;
  await pool(targets, 2, async (it) => {
    await sleep(400);
    try {
      it.url = await decodeGoogleNews(it.gnLink);
      decoded++;
    } catch {
      it.url = it.gnLink; // 변환 실패해도 구글 뉴스 주소로 원문 이동은 가능
      return;
    }
    try {
      const { text } = await getText(it.url, {}, 10000);
      const body = extractText(text);
      if (body.length > 100) { it.body = body; bodies++; }
    } catch {}
  });
  for (const c of Object.values(result)) for (const it of c.items) if (!it.url) it.url = it.gnLink;
  log(`  원문 주소 변환 ${decoded}/${targets.length}, 본문 읽기 ${bodies}/${targets.length}`);
  if (decoded < targets.length / 2) issues.push(`원문 주소 변환이 절반 넘게 실패 (${decoded}/${targets.length})`);
  const total = Object.values(result).reduce((s, c) => s + c.items.length, 0);
  if (total === 0) issues.unshift("⚠️ 오늘은 뉴스를 하나도 가져오지 못함 (구글 뉴스 일시 차단 가능성)");
  return { news: result, issues };
}
