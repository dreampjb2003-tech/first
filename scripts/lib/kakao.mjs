// 카카오 '나에게 보내기': 저장된 토큰 자동 갱신 → 리스트 메시지 → 실패하면 텍스트 메시지
import { Redis } from "@upstash/redis";
import { KAUTH, KAPI, TOKEN_KEY, siteUrl, toStored } from "../../lib/kakao-shared.mjs";

function redis() {
  if (!process.env.KV_REST_API_URL) throw new Error("KV_REST_API_URL 없음");
  return new Redis({ url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN });
}

async function getAccessToken() {
  const r = redis();
  const t = await r.get(TOKEN_KEY);
  if (!t) throw new Error("카카오 연결이 아직 안 됨 (사이트의 /api/kakao/login 에서 연결)");
  // 만료 1시간 전부터는 갱신. 갱신하면 refresh token도 새로 받을 수 있음
  if (t.access_expires_at - Date.now() > 3600e3) return t.access_token;
  const res = await fetch(`${KAUTH}/oauth/token`, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "refresh_token", client_id: process.env.KAKAO_REST_API_KEY, refresh_token: t.refresh_token }),
  });
  const j = await res.json();
  if (!res.ok || !j.access_token) throw new Error(`카카오 토큰 갱신 실패: ${j.error_code ?? ""} ${j.error_description ?? ""}`);
  await r.set(TOKEN_KEY, toStored(j, t));
  console.log("   카카오 토큰 갱신 완료");
  return j.access_token;
}

async function send(token, template) {
  const res = await fetch(`${KAPI}/v2/api/talk/memo/default/send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: new URLSearchParams({ template_object: JSON.stringify(template) }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.result_code !== 0) throw new Error(`HTTP ${res.status} ${j.code ?? ""} ${j.msg ?? ""}`);
}

const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export async function sendBriefing(b) {
  const url = `${siteUrl()}/b/${b.date}`;
  const link = { web_url: url, mobile_web_url: url };
  const [y, m, d] = b.date.split("-").map(Number);
  const header = `도화원기 브리핑 ${m}/${d}`;
  const token = await getAccessToken();
  const list = {
    object_type: "list",
    header_title: header,
    header_link: link,
    contents: b.headline.slice(0, 3).map((h, i) => ({ title: cut(`${i + 1}. ${h}`, 60), description: "", link })),
    buttons: [{ title: "전문보기", link }],
  };
  try {
    await send(token, list);
    console.log("   카톡 발송 완료 (리스트 메시지)");
  } catch (e) {
    console.log("   리스트 메시지 실패 → 텍스트로 재발송:", e.message);
    const text = {
      object_type: "text",
      text: cut(`📋 ${header}\n\n` + b.headline.map((h, i) => `${i + 1}. ${h}`).join("\n\n"), 200),
      link,
      button_title: "전문보기",
    };
    await send(token, text);
    console.log("   카톡 발송 완료 (텍스트 메시지)");
  }
}
