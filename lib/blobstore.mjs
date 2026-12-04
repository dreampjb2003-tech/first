// 저장소: Vercel Blob (비공개). 웹사이트와 매일 실행 프로그램이 같이 씀.
// BLOB_READ_WRITE_TOKEN 이 있어야 동작한다.
import { put, get } from "@vercel/blob";

export const hasStore = () => !!process.env.BLOB_READ_WRITE_TOKEN;

export async function getJSON(pathname) {
  const r = await get(pathname, { access: "private", useCache: false });
  if (!r || !r.stream) return null;
  const text = await new Response(r.stream).text();
  return JSON.parse(text);
}

export async function putJSON(pathname, data) {
  await put(pathname, JSON.stringify(data), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

// 저장 경로
export const P = {
  index: "index.json", // { latest, dates: [{ date, headline }] }
  briefing: (d) => `briefings/${d}.json`,
  kakaoToken: "kakao/token.json",
  ytHistory: "yt-history.json",
  smartplace: "smartplace/latest.json",
};

// 카카오 REST API 키: Vercel 환경변수에 있으면 그것, 없으면 /setup 페이지에서 저장한 값
export async function getKakaoKey() {
  if (process.env.KAKAO_REST_API_KEY) return process.env.KAKAO_REST_API_KEY;
  const c = await getJSON("kakao/config.json").catch(() => null);
  return c?.rest_api_key ?? null;
}
