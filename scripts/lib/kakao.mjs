// 카카오 '나에게 보내기': 저장된 토큰 자동 갱신 → 리스트 메시지 → 실패하면 텍스트 메시지
import { getAccessToken, sendBriefingWithToken } from "../../lib/kakao-shared.mjs";

export async function sendBriefing(b) {
  const how = await sendBriefingWithToken(await getAccessToken(), b);
  console.log(`   카톡 발송 완료 (${how})`);
}
