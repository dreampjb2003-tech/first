// 카카오 공통 (웹사이트와 매일 실행 프로그램이 같이 씀)
import { hasStore, getJSON, putJSON, getKakaoKey } from "./blobstore.mjs";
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

// 카톡 보내기 (리스트 메시지 → 실패하면 텍스트 메시지)
async function sendTemplate(token, template) {
  const res = await fetch(`${KAPI}/v2/api/talk/memo/default/send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: new URLSearchParams({ template_object: JSON.stringify(template) }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.result_code !== 0) throw new Error(`HTTP ${res.status} ${j.code ?? ""} ${j.msg ?? ""}`);
}

const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export async function sendBriefingWithToken(token, b) {
  const url = `${siteUrl()}/b/${b.date}`;
  const link = { web_url: url, mobile_web_url: url };
  const [, m, d] = b.date.split("-").map(Number);
  // 월요일(새 스마트플레이스 소식 글이 나온 날)엔 제목에 알림 한 줄
  const header = `도화원기 브리핑 ${m}/${d}` + (b.smartplace?.weekOf === b.date ? " · 📝 이번 주 소식 글 도착" : "");
  const list = {
    object_type: "list",
    header_title: header,
    header_link: link,
    contents: b.headline.slice(0, 3).map((h, i) => ({ title: cut(`${i + 1}. ${h}`, 60), description: "", link })),
    buttons: [{ title: "전문보기", link }],
  };
  try {
    await sendTemplate(token, list);
    return "list";
  } catch (e) {
    const text = {
      object_type: "text",
      text: cut(`📋 ${header}\n\n` + b.headline.map((h, i) => `${i + 1}. ${h}`).join("\n\n"), 200),
      link,
      button_title: "전문보기",
    };
    await sendTemplate(token, text);
    return `text (리스트 실패: ${e.message})`;
  }
}

// 저장된 토큰을 꺼내고, 만료 1시간 전부터는 자동 갱신 (refresh token도 새로 받을 수 있음)
export async function getAccessToken() {
  if (!hasStore()) throw new Error("BLOB_READ_WRITE_TOKEN 없음");
  const t = await getJSON(TOKEN_KEY).catch(() => null);
  if (!t) throw new Error("카카오 연결이 아직 안 됨 (사이트의 /setup 에서 연결)");
  if (t.access_expires_at - Date.now() > 3600e3) return t.access_token;
  const res = await fetch(`${KAUTH}/oauth/token`, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "refresh_token", client_id: (await getKakaoKey()) ?? "", refresh_token: t.refresh_token }),
  });
  const j = await res.json();
  if (!res.ok || !j.access_token) throw new Error(`카카오 토큰 갱신 실패: ${j.error_code ?? ""} ${j.error_description ?? ""}`);
  await putJSON(TOKEN_KEY, toStored(j, t));
  return j.access_token;
}
