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
  const header = `도화원기 브리핑 ${m}/${d}`;
  const list = {
    object_type: "list",
    header_title: header,
    header_link: link,
    contents: b.headline.slice(0, 3).map((h, i) => ({ title: cut(`${i + 1}. ${h}`, 60), description: "", link })),
    buttons: [{ title: "전문보기", link }],
  };
  // 오늘의 콘텐츠가 있으면 [오늘 콘텐츠] 버튼 추가 (리스트 템플릿은 버튼 2개까지)
  if (b.content) {
    const c = `${siteUrl()}/content`;
    list.buttons.push({ title: "오늘 콘텐츠", link: { web_url: c, mobile_web_url: c } });
  }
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
