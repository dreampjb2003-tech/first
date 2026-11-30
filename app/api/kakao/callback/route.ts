import { NextResponse } from "next/server";
import { hasStore, putJSON, getKakaoKey } from "@/lib/blobstore.mjs";
import { KAUTH, TOKEN_KEY, siteUrl, toStored, sendBriefingWithToken } from "@/lib/kakao-shared.mjs";
import { getLatest } from "@/lib/data";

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
  if (!hasStore()) return page("저장소 없음", "Vercel Blob 저장소 연결이 아직 안 되어 있습니다.", 500);

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: (await getKakaoKey()) ?? "",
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
  await putJSON(TOKEN_KEY, toStored(j));
  // 연결 확인용으로 최신 브리핑을 바로 한 번 보낸다
  let sent = "";
  try {
    const b = await getLatest();
    if (b) {
      await sendBriefingWithToken(j.access_token, b);
      sent = "<br><br>📱 지금 카카오톡 <b>'나와의 채팅'</b>을 열어 보세요. 첫 브리핑을 보냈어요!";
    }
  } catch (e) {
    sent = `<br><br>⚠️ 연결은 됐지만 시험 메시지 발송은 실패했어요: ${String((e as Error).message).slice(0, 200)}`;
  }
  return page("카카오 연결 완료 ✅", "이제 매일 아침 '나와의 채팅'으로 브리핑이 갑니다." + sent);
}
