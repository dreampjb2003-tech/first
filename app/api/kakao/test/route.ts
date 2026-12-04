import { NextResponse } from "next/server";
import { hasStore, getJSON, putJSON } from "@/lib/blobstore.mjs";
import { getAccessToken, sendBriefingWithToken } from "@/lib/kakao-shared.mjs";
import { getLatest } from "@/lib/data";

export const dynamic = "force-dynamic";

const LAST_KEY = "kakao/last-test.json";

function page(title: string, msg: string, status = 200) {
  return new NextResponse(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:24px;line-height:1.7;font-size:18px"><h2>${title}</h2><p>${msg}</p><p><a href="/setup">← 돌아가기</a></p></body>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

// 시험 카톡: 저장된 최신 브리핑을 '나와의 채팅'으로 한 번 보낸다 (1분에 1번까지)
export async function POST() {
  if (!hasStore()) return page("저장소 없음", "저장소 연결이 아직 안 되어 있습니다.", 500);
  const last = await getJSON<{ at?: number }>(LAST_KEY).catch(() => null);
  if (last?.at && Date.now() - last.at < 60e3) {
    return page("잠깐만요 ⏳", "방금 보냈어요. 1분 뒤에 다시 눌러 주세요. 먼저 카카오톡 '나와의 채팅'을 확인해 보세요.", 429);
  }
  await putJSON(LAST_KEY, { at: Date.now() });
  try {
    const b = await getLatest();
    if (!b) return page("보낼 브리핑이 없어요", "아직 만들어진 브리핑이 없습니다.", 404);
    await sendBriefingWithToken(await getAccessToken(), b);
    return page("보냈어요 📱", "카카오톡을 열고 <b>'나와의 채팅'</b>을 확인해 보세요.<br>(지난번에 만들어 둔 브리핑이 갑니다.)");
  } catch (e) {
    return page("보내기 실패 ⚠️", `이 화면 사진을 찍어서 보내 주세요.<br><small>${String((e as Error).message).slice(0, 200)}</small>`, 500);
  }
}
