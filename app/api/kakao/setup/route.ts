import { NextResponse } from "next/server";
import { hasStore, getJSON, putJSON, getKakaoKey } from "@/lib/blobstore.mjs";
import { KAUTH, TOKEN_KEY, siteUrl, getAccessToken } from "@/lib/kakao-shared.mjs";

export const dynamic = "force-dynamic";

function page(title: string, msg: string, status = 200) {
  return new NextResponse(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:24px;line-height:1.7;font-size:18px"><h2>${title}</h2><p>${msg}</p><p><a href="/setup">← 다시 하기</a></p></body>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

export async function POST(req: Request) {
  if (!hasStore()) return page("저장소 없음", "저장소 연결이 아직 안 되어 있습니다.", 500);
  const t = await getJSON<{ refresh_expires_at?: number }>(TOKEN_KEY).catch(() => null);
  // 토큰이 있어도 갱신이 실패하면(키 바뀜·시크릿 문제 등) 고장 난 연결로 보고 다시 연결을 허용
  let connected = !!t && (t.refresh_expires_at ?? 0) > Date.now();
  if (connected) connected = await getAccessToken().then(() => true, () => false);
  const form = await req.formData();
  const raw = String(form.get("key") ?? "").replace(/\s+/g, "");
  let key = await getKakaoKey();
  if (raw) {
    if (!/^[0-9A-Za-z_-]{20,80}$/.test(raw)) {
      return page("키 모양이 달라요", "REST API 키는 영어와 숫자로 된 긴 글자예요. 어드민 키나 다른 키가 아닌지 확인하고, 앞뒤 빈칸 없이 다시 붙여넣어 주세요.", 400);
    }
    if (connected && key && key !== raw) {
      return page("이미 연결되어 있어요 ✅", "카카오가 이미 연결되어 있습니다. 매일 아침 카톡으로 브리핑이 갑니다.");
    }
    if (!process.env.KAKAO_REST_API_KEY) await putJSON("kakao/config.json", { rest_api_key: raw, saved_at: new Date().toISOString() });
    key = raw;
  }
  if (!key) return page("키가 비어 있어요", "REST API 키를 붙여넣어 주세요.", 400);
  // 이미 연결돼 있어도, 저장된 것과 같은 키를 직접 붙여넣었다면 주인으로 보고 다시 연결 허용 (다른 카카오 계정으로 바꿀 때)
  if (connected && raw !== key) return page("이미 연결되어 있어요 ✅", "매일 아침 카톡으로 브리핑이 갑니다.");
  const url = new URL(`${KAUTH}/oauth/authorize`);
  url.searchParams.set("client_id", key);
  url.searchParams.set("redirect_uri", `${siteUrl()}/api/kakao/callback`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "talk_message");
  url.searchParams.set("prompt", "login"); // 매번 계정을 다시 고르게 해서, 휴대폰 카톡과 같은 계정으로 연결하기 쉽게
  return NextResponse.redirect(url.toString(), 303);
}
