// AI 요약: 사장님 Claude 구독으로 `claude -p` 실행 (API 키 요금 없음)
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SELLING = readFileSync(path.join(ROOT, "docs/selling-points.md"), "utf8");

const SYSTEM = `너는 '도화원기'(경기 김포 장기동 수제 중식요리주점) 사장님의 전속 경영·마케팅 참모다.
사장님은 직접 요리하는 중국인 주방장 부부 본인이며, 코딩·마케팅 용어에 익숙하지 않다. (사장님이 요리를 안 하는 것처럼 쓰지 말 것) 쉬운 한국어, 존댓말로 쓴다.

[반드시 지킬 것]
1. 아래 '셀링포인트 마스터 문서'가 도화원기에 대한 최상위 사실 기준이다. 이 문서에 없는 도화원기 숫자·사실은 만들지 않는다.
2. 기사 해설에서는 기사 제목·본문에 있는 숫자와 사실만 쓴다. 기사에 없는 숫자·기관명·날짜를 지어내지 않는다. 본문이 없으면 제목에서 확실히 알 수 있는 것만 쓰고 추측은 "~일 수 있습니다"로 표시한다.
3. 일반론("SNS를 활용하세요") 금지. 도화원기의 실제 메뉴(바지락볶음·깐풍가지·탕수육·짬뽕탕·마파두부, 2·3·4인 세트), 실제 고객(5명 이상 회식·친구모임·동호회·가족모임 장소 결정자, 40~50대 단체), 실제 강점(10년 중식 기술, 중국인 주방장 부부, 주문 후 웍 조리, 최대 약 35명, 네이버 예약, 맛없으면 100% 환불)에 연결해 구체적으로 쓴다.
4. 사장님 목표: 월매출 약 2,000만 원 → 5,000만 원. 우선순위: 단체 모임 늘리기 > 평일 손님 > 2인 세트 이용 > 인스타그램 홍보. 단골 확보·원가·김포 경기도 신경 쓰고 있다.
5. "오늘 해볼 일"은 오늘 30분 안에 돈 안 들이고(또는 아주 적게) 할 수 있는 구체적 행동 하나.
6. 경쟁사 비하 금지. "빨리 나온다"는 표현 금지(주문 후 조리). 리뷰 개수 숫자 사용 금지.

===== 셀링포인트 마스터 문서 =====
${SELLING}`;

function runClaude(prompt, schema, label) {
  return new Promise((resolve, reject) => {
    const args = [
      "-p", "--model", "sonnet",
      "--output-format", "json",
      "--json-schema", JSON.stringify(schema),
      "--append-system-prompt", SYSTEM,
      "--tools", "",
      "--no-session-persistence",
    ];
    // 저장소 폴더 밖(임시 폴더)에서 실행 → 프로젝트 설정이 섞이지 않게
    const p = spawn("claude", args, { cwd: tmpdir(), env: process.env, stdio: ["pipe", "pipe", "pipe"] });
    let out = "", err = "";
    const timer = setTimeout(() => { p.kill("SIGKILL"); reject(new Error(`${label}: 시간 초과`)); }, 15 * 60e3);
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => {
      clearTimeout(timer);
      try {
        const j = JSON.parse(out);
        if (j.is_error || !j.structured_output) throw new Error(String(j.result || "형식 오류").slice(0, 300));
        resolve(j.structured_output);
      } catch (e) {
        reject(new Error(`${label}: claude 실패 (코드 ${code}) ${e.message} ${err.slice(0, 300)}`));
      }
    });
    p.stdin.end(prompt);
  });
}

const str = { type: "string" };
const strArr = { type: "array", items: str };
const stepCard = { type: "object", properties: { title: str, why: str, steps: strArr }, required: ["title", "why", "steps"] };

const NEWS_SCHEMA = {
  type: "object",
  properties: {
    categories: {
      type: "array",
      items: {
        type: "object",
        properties: {
          key: str,
          picks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string", description: "후보 기사 id (예: local-3). 반드시 목록에 있는 id" },
                summary: { type: "string", description: "상세 요약 4~6문장" },
                keyPoints: { type: "array", items: str, description: "핵심 포인트 2~3개" },
                impact: { type: "string", description: "도화원기 사장님께 미치는 영향 2~3문장, 구체적으로" },
                todo: { type: "string", description: "오늘 해볼 일 1가지" },
              },
              required: ["id", "summary", "keyPoints", "impact", "todo"],
            },
          },
        },
        required: ["key", "picks"],
      },
    },
  },
  required: ["categories"],
};

const FINAL_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "array", items: str, description: "오늘의 핵심 3가지. 각 45자 이내" },
    goalAction: stepCard,
    marketingTip: stepCard,
    marketingVideos: {
      type: "array",
      items: { type: "object", properties: { videoId: str, reason: str }, required: ["videoId", "reason"] },
    },
    lesson: {
      type: "object",
      properties: { title: str, body: str, apply: strArr },
      required: ["title", "body", "apply"],
    },
    growthVideos: {
      type: "array",
      items: { type: "object", properties: { videoId: str, reason: str }, required: ["videoId", "reason"] },
    },
  },
  required: ["headline", "goalAction", "marketingTip", "marketingVideos", "lesson", "growthVideos"],
};

function newsBlock(news, keys) {
  return keys
    .map((k) => {
      const c = news[k];
      const lines = c.items.map((it, i) => {
        const body = it.body ? `\n   본문 일부: ${it.body}` : "\n   (본문 없음: 제목만 참고)";
        return `- id: ${k}-${i} | ${it.title} | ${it.source} | ${it.publishedAt.slice(0, 10)}${body}`;
      });
      return `### 분야 key=${k} (${c.name})\n${lines.join("\n")}`;
    })
    .join("\n\n");
}

export async function summarizeNews(news, date) {
  const keys = Object.keys(news);
  const half = Math.ceil(keys.length / 2);
  const groups = [keys.slice(0, half), keys.slice(half)];
  const prompt = (ks) => `오늘은 ${date}입니다. 아래는 최근 2일 뉴스 후보입니다.
각 분야에서 도화원기 사장님께 실제로 도움이 되는 기사를 1~3개 골라 해설하세요.
- 도화원기와 관련 없는 기사(정치 지지율, 다른 지역만의 행사, 해외 단순 시세, 기업 홍보성 수상 소식 등)는 고르지 마세요.
- 정말 쓸 만한 기사가 없으면 그 분야의 picks는 빈 배열로 두세요. 억지로 채우지 마세요.
- 같은 내용의 기사는 하나만 고르세요.
- id는 반드시 아래 목록의 id를 그대로 쓰세요.

${newsBlock(news, ks)}`;
  const results = await Promise.all(groups.map((ks, i) => runClaude(prompt(ks), NEWS_SCHEMA, `뉴스 요약 ${i + 1}`)));
  return results.flatMap((r) => r.categories);
}

function videoList(list) {
  return list.map((v) => `- videoId: ${v.videoId} | ${v.title} | 채널: ${v.channel} | ${v.published} | ${v.views}`).join("\n");
}

export async function makeFinal({ date, weekday, picksText, youtube, recentIds, lessonTopic }) {
  const avoid = recentIds.length ? `\n최근 7일 안에 이미 추천한 영상(되도록 피하기): ${recentIds.join(", ")}` : "";
  const prompt = `오늘은 ${date} (${weekday}요일)입니다. 시기(연말·계절·요일)를 고려하세요.

[오늘 고른 뉴스와 해설]
${picksText || "(오늘은 고른 뉴스가 없음)"}

[할 일]
1. headline: 오늘의 핵심 3가지. 카톡으로 갑니다. 각 45자 이내, 사장님이 바로 이해할 문장. 뉴스나 오늘의 할 일 중 가장 중요한 것.
2. goalAction: 월 5,000만 원 목표를 위한 '오늘의 한 수'. 단체 모임 늘리기를 최우선으로, 오늘 날짜·요일에 맞는 구체적 행동 3~4단계.
3. marketingTip: 오늘의 마케팅 팁. 바로 따라 할 단계 3~5개. 도화원기 셀링포인트("오늘 장소 잘 골랐다")를 살릴 것.
4. marketingVideos: 아래 [이상한마케팅 영상]에서 1개 이상 + [일반 영상]에서 골라 총 3개. 그날 고민·시기에 맞는 것. reason은 왜 오늘 이 영상인지 1문장.
5. lesson: 오늘의 사장 공부. 주제: "${lessonTopic}". 사업가로 성장하는 데 필요한 내용을 쉬운 말로 4~6문장 설명(body)하고, 도화원기에 적용하는 행동 3개(apply). 도화원기 숫자는 문서에 있는 것만.
6. growthVideos: [성장 영상] 또는 [이상한마케팅 영상]에서 오늘 공부 주제에 맞는 영상 1~2개 (marketingVideos와 겹치지 않게).
- videoId는 반드시 아래 목록에 있는 것만 쓰세요. 목록에 없는 영상을 지어내지 마세요.${avoid}

[이상한마케팅 영상]
${videoList(youtube.isanghan) || "(없음)"}

[일반 영상]
${videoList(youtube.general) || "(없음)"}

[성장 영상]
${videoList(youtube.growth) || "(없음)"}`;
  return runClaude(prompt, FINAL_SCHEMA, "종합 브리핑");
}

const CONTENT_SCHEMA = {
  type: "object",
  properties: {
    blog: {
      type: "object",
      properties: {
        title: { type: "string", description: "네이버 블로그 제목. 앞부분에 '김포 장기동 회식' 같은 검색어 + 뒷부분에 클릭하고 싶은 후킹 문구, 40자 이내" },
        body: { type: "string", description: "본문 1,200~1,800자. 첫 3문장 안에 오늘의 후킹(공감·반전·질문)으로 시작하고, 끝까지 읽게 만들 것. 소제목은 ■로 시작. 사진 넣을 곳은 [사진: 무엇을 찍은 사진] 한 줄로 표시(4~6곳). 마지막에 위치·영업시간·주차·네이버 예약 안내" },
        tags: { type: "array", items: str, description: "태그 8~12개, # 없이" },
      },
      required: ["title", "body", "tags"],
    },
    place: {
      type: "object",
      properties: { body: { type: "string", description: "네이버 플레이스 '소식' 글. 300자 이내, 핵심만" } },
      required: ["body"],
    },
    daangn: {
      type: "object",
      properties: {
        title: { type: "string", description: "당근 비즈프로필 소식 제목, 25자 이내, 동네 이웃에게 말하듯 + 궁금해서 누르게" },
        body: { type: "string", description: "본문 400자 이내. 장기동·운양동 이웃에게 친근하게" },
      },
      required: ["title", "body"],
    },
    shortVideo: {
      type: "object",
      description: "인스타 릴스·유튜브 쇼츠 공용 15~30초 영상 대본. 사장님이 휴대폰으로 바로 찍을 수 있는 장면만",
      properties: {
        hookOptions: { type: "array", items: str, description: "첫 2초 큰 자막 후보 3개. 서로 다른 각도, 각 18자 이내" },
        hook: { type: "string", description: "hookOptions 중 가장 강한 것 1개(그대로 복사)" },
        scenes: {
          type: "array",
          description: "장면 4~6개",
          items: {
            type: "object",
            properties: { shot: { type: "string", description: "찍을 장면(예: 웍에 불 올라오는 순간 가까이)" }, text: { type: "string", description: "화면 자막 20자 이내" } },
            required: ["shot", "text"],
          },
        },
        caption: { type: "string", description: "인스타 본문 글 300자 이내. 첫 줄(더보기 전에 보이는 부분)이 후킹 문장" },
        hashtags: { type: "array", items: str, description: "해시태그 10~15개, # 없이" },
      },
      required: ["hookOptions", "hook", "scenes", "caption", "hashtags"],
    },
    youtube: {
      type: "object",
      properties: {
        title: { type: "string", description: "유튜브 쇼츠 제목 40자 이내, 후킹 문구로 시작" },
        description: { type: "string", description: "설명 300자 이내, 위치·예약 안내 포함" },
        tags: { type: "array", items: str, description: "태그 8~12개" },
      },
      required: ["title", "description", "tags"],
    },
  },
  required: ["blog", "place", "daangn", "shortVideo", "youtube"],
};

// 오늘의 콘텐츠: 블로그·플레이스·당근·릴스/쇼츠·유튜브 게시물 초안 (뉴스와 무관해서 종합 브리핑과 동시에 실행)
export async function makeContent({ date, weekday, theme, hookStyle }) {
  const prompt = `오늘은 ${date} (${weekday}요일)입니다. 오늘 도화원기가 올릴 홍보 게시물을 플랫폼별로 써 주세요.
오늘의 주제: "${theme}"
오늘의 후킹 방식: ${hookStyle}

[후킹 규칙] 사람들은 첫 1~2초, 첫 줄만 보고 넘길지 정합니다.
- 릴스·쇼츠 첫 자막, 블로그 제목·첫 문장, 인스타 첫 줄, 당근 제목, 유튜브 제목은 모두 '오늘의 후킹 방식'으로 강하게 씁니다.
- 후킹은 손님(모임 장소를 정하는 사람)의 마음에서 시작합니다. 가게 자랑("저희는 맛집입니다")으로 시작하지 않습니다.
- 강하되 거짓 없이: 사실과 다른 과장, 낚시성 거짓말, 없는 이벤트·할인으로 후킹하지 않습니다. 후킹으로 꺼낸 걱정·궁금증은 같은 글 안에서 문서의 실제 증거로 반드시 답합니다.
- 흔한 말(맛있다·분위기 좋다·정성껏·가성비·모임하기 좋다)로 후킹하지 않습니다.
- 릴스·쇼츠 장면은 첫 장면이 후킹 자막과 딱 맞는, 눈을 붙잡는 장면(웍 불꽃, 요리가 테이블에 깔리는 순간 등)이어야 합니다.
시기(연말·계절·요일)에 맞게 쓰세요.

[반드시 지킬 것]
- 이 글은 손님이 읽는 글입니다. 사장님 시점(1인칭, "저희 도화원기")으로, 존댓말로 씁니다.
- 셀링포인트 문서에 있는 사실·메뉴·가격만 씁니다. 없는 메뉴·가격·이벤트·할인·수상·방송 출연을 지어내지 않습니다.
- 문서의 증거표에서 '내부 사업 판단에 사용'인 숫자(월매출·순수익률·평균 결제금액)는 손님용 글에 절대 쓰지 않습니다. 리뷰 개수도 쓰지 않습니다.
- 손님 후기나 리뷰를 지어내지 않습니다. "손님들이 ~라고 하셨다" 같은 가짜 인용 금지.
- 핵심 메시지: 일반 중국집도 일반 술집도 아닌, 제대로 만든 중식요리를 여러 개 펼쳐놓고 술과 함께 모임을 즐기는 곳. 장소를 고른 사람이 "오늘 장소 잘 골랐다"는 말을 듣는 곳.
- "빨리 나온다" 금지(주문 후 조리). 단체는 미리 예약하면 준비가 수월하다는 식으로 안내합니다.
- 주차는 매장 앞 2대 + 도보 약 3분 공영주차장으로 정확히 안내합니다.
- 과장 광고 표현(최고, 1등, 무조건 등)과 경쟁 가게 비하 금지.
- 블로그·당근·플레이스·인스타 글이 서로 똑같은 문장이 되지 않게 플랫폼 성격에 맞게 다르게 씁니다.`;
  return runClaude(prompt, CONTENT_SCHEMA, "오늘의 콘텐츠");
}
