// 카카오 '나에게 보내기': 저장된 토큰 자동 갱신 → 리스트 메시지 → 실패하면 텍스트 메시지
import { KAUTH, TOKEN_KEY, toStored, sendBriefingWithToken } from "../../lib/kakao-shared.mjs";
import { hasStore, getJSON, putJSON, getKakaoKey } from "../../lib/blobstore.mjs";

async function getAccessToken() {
  if (!hasStore()) throw new Error("BLOB_READ_WRITE_TOKEN 없음");
  const t = await getJSON(TOKEN_KEY).catch(() => null);
  if (!t) throw new Error("카카오 연결이 아직 안 됨 (사이트의 /setup 에서 연결)");
  // 만료 1시간 전부터는 갱신. 갱신하면 refresh token도 새로 받을 수 있음
  if (t.access_expires_at - Date.now() > 3600e3) return t.access_token;
  const res = await fetch(`${KAUTH}/oauth/token`, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "refresh_token", client_id: await getKakaoKey(), refresh_token: t.refresh_token }),
  });
  const j = await res.json();
  if (!res.ok || !j.access_token) throw new Error(`카카오 토큰 갱신 실패: ${j.error_code ?? ""} ${j.error_description ?? ""}`);
  await putJSON(TOKEN_KEY, toStored(j, t));
  console.log("   카카오 토큰 갱신 완료");
  return j.access_token;
}

export async function sendBriefing(b) {
  const how = await sendBriefingWithToken(await getAccessToken(), b);
  console.log(`   카톡 발송 완료 (${how})`);
}
