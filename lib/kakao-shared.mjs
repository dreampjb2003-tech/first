// 카카오 공통 (웹사이트와 매일 실행 프로그램이 같이 씀)
export const KAUTH = "https://kauth.kakao.com";
export const KAPI = "https://kapi.kakao.com";
export const TOKEN_KEY = "kakao/token.json";

export function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "https://dohwa-briefing.vercel.app";
}

export function toStored(j, prev = {}) {
  const now = Date.now();
  return {
    access_token: j.access_token,
    access_expires_at: now + (j.expires_in ?? 0) * 1000,
    refresh_token: j.refresh_token ?? prev.refresh_token,
    refresh_expires_at: j.refresh_token_expires_in ? now + j.refresh_token_expires_in * 1000 : prev.refresh_expires_at,
    updated_at: new Date(now).toISOString(),
  };
}
