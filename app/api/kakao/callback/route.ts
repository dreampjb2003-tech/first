import { NextResponse } from "next/server";
import { Redis } from "@upstash/redis";
// @ts-expect-error 공용 mjs 모듈
import { KAUTH, TOKEN_KEY, siteUrl, toStored } from "@/lib/kakao-shared.mjs";

export const dynamic = "force-dynamic";

function page(title: string, msg: string, status = 200) {
  return new NextResponse(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:24px;line-height:1.6"><h2>${title}</h2><p>${msg}</p></body>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const code = u.searchParams.get("code");
  if (!code) return page("연결 취소됨", `카카오 로그인이 취소되었거나 실패했습니다. (${u.searchParams.get("error") ?? ""})`, 400);
  if (!process.env.KV_REST_API_URL) return page("저장소 없음", "Upstash(KV) 연결이 아직 안 되어 있습니다.", 500);

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: process.env.KAKAO_REST_API_KEY!,
    redirect_uri: `${siteUrl()}/api/kakao/callback`,
    code,
  });
  const res = await fetch(`${KAUTH}/oauth/token`, { method: "POST", body });
  const j = await res.json();
  if (!res.ok || !j.access_token) {
    return page("토큰 발급 실패", `카카오 응답: ${j.error_code ?? ""} ${j.error_description ?? j.error ?? ""}`, 400);
  }
  if (!String(j.scope ?? "").includes("talk_message")) {
    return page("메시지 권한이 빠졌어요", "로그인 동의 화면에서 '카카오톡 메시지 전송'에 체크해야 합니다. 이 페이지를 닫고 다시 연결해 주세요.", 400);
  }
  const r = new Redis({ url: process.env.KV_REST_API_URL!, token: process.env.KV_REST_API_TOKEN! });
  await r.set(TOKEN_KEY, toStored(j));
  return page("카카오 연결 완료 ✅", "이제 매일 아침 '나와의 채팅'으로 브리핑이 갑니다. 이 창은 닫으셔도 됩니다.");
}
