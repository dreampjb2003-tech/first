import { NextResponse } from "next/server";
import { Redis } from "@upstash/redis";
// @ts-expect-error 공용 mjs 모듈
import { KAUTH, TOKEN_KEY, siteUrl } from "@/lib/kakao-shared.mjs";

export const dynamic = "force-dynamic";

export async function GET() {
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key) return new NextResponse("KAKAO_REST_API_KEY가 Vercel 환경변수에 없습니다.", { status: 500 });
  // 이미 연결돼 있으면 다른 사람이 덮어쓰지 못하게 막음
  if (process.env.KV_REST_API_URL) {
    const r = new Redis({ url: process.env.KV_REST_API_URL!, token: process.env.KV_REST_API_TOKEN! });
    const t = await r.get<{ refresh_expires_at?: number }>(TOKEN_KEY);
    if (t && (t.refresh_expires_at ?? 0) > Date.now()) {
      return new NextResponse(
        "<meta charset='utf-8'><h2>이미 카카오가 연결되어 있습니다 ✅</h2><p>다시 연결이 필요하면 개발 파트너에게 말씀해 주세요.</p>",
        { headers: { "content-type": "text/html; charset=utf-8" } }
      );
    }
  }
  const url = new URL(`${KAUTH}/oauth/authorize`);
  url.searchParams.set("client_id", key);
  url.searchParams.set("redirect_uri", `${siteUrl()}/api/kakao/callback`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "talk_message");
  return NextResponse.redirect(url.toString());
}
