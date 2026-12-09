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

// ===== 스마트플레이스 도우미 (매주 월요일) =====
const SMARTPLACE_SCHEMA = {
  type: "object",
  properties: {
    post: {
      type: "object",
      properties: {
        title: { type: "string", description: "소식 제목 30자 이내" },
        body: { type: "string", description: "소식 본문 300~500자. 줄바꿈 포함. 이모지 2~4개. 마지막 줄은 예약 안내(네이버 예약)" },
        photo: { type: "string", description: "같이 올릴 사진 추천 1문장 (어떤 음식·장면을 어떻게 찍을지)" },
      },
      required: ["title", "body", "photo"],
    },
    coupon: {
      type: "object",
      properties: {
        name: { type: "string", description: "쿠폰 이름 20자 이내" },
        condition: { type: "string", description: "사용 조건 (요일·인원·메뉴). 금액·할인율을 쓸 땐 원가를 해치지 않게 서비스 메뉴 위주" },
        why: { type: "string", description: "이 쿠폰이 이번 주에 필요한 이유 1~2문장" },
      },
      required: ["name", "condition", "why"],
    },
    todos: { type: "array", items: stepCard, description: "이번 주 스마트플레이스 할 일 정확히 3개. 각 steps 2~4개, 스마트플레이스 화면에서 누를 메뉴 이름까지 쉽게" },
  },
  required: ["post", "coupon", "todos"],
};

export async function makeSmartplace({ date, weekday, picksText }) {
  const prompt = `오늘은 ${date} (${weekday}요일)입니다. 이번 한 주(오늘부터 7일) 동안 쓸 '네이버 스마트플레이스 도우미' 내용을 만드세요.
사장님은 58세이고 인터넷이 느리십니다. 초등학생도 이해할 쉬운 말로 쓰세요.

[목표] 월매출 약 2,000만 원 → 2배 이상. 우선순위: 단체 모임(5명 이상 회식·모임) > 평일 손님 > 2인 세트 이용 > 인스타그램.
[시기] 날짜를 보고 계절·연말연시·명절·월초/월말·평일/주말 흐름을 반영하세요.

[이번 주 참고 뉴스]
${picksText || "(없음)"}

[만들 것]
1. post: 스마트플레이스 '소식'에 그대로 붙여 넣을 글. 이번 주 가장 중요한 우선순위 하나(보통 단체 모임)에 집중. 장소를 고르는 사람(총무·모임 주선자)이 "여기로 하면 칭찬받겠다"고 느끼게. 실제 메뉴·세트 가격·최대 인원 등은 문서에 있는 것만.
2. coupon: 스마트플레이스 쿠폰 아이디어 1개. 평일 손님 또는 단체 모임을 늘리는 쪽. 문서에 없는 가격·할인율을 단정하지 말고, 할인보다 '서비스 메뉴 1개' 같은 방식을 우선.
3. todos: 이번 주 스마트플레이스에서 할 일 3가지 (예: 대표 사진 바꾸기, 메뉴 사진·설명 보강, 단체석·주차 정보 채우기, 예약 상품 정리, 리뷰 답글, 대표 키워드 점검). 각 할 일은 why에 '왜 매출에 도움이 되는지' 1문장, steps에 누를 곳까지 쉽게.
- 리뷰 개수·별점 숫자는 쓰지 마세요. "빨리 나온다" 금지. 경쟁사 언급 금지.`;
  return runClaude(prompt, SMARTPLACE_SCHEMA, "스마트플레이스");
}

// ===== 사업가 수업 (본질 강화 · 절대가치 · 마케팅) =====
const pick = (desc) => ({
  type: "array",
  description: desc,
  items: { type: "object", properties: { id: str, takeaway: { type: "string", description: "이 자료에서 배울 점 1~2문장" } }, required: ["id", "takeaway"] },
});
const SCHOOL_SCHEMA = {
  type: "object",
  properties: {
    tracks: {
      type: "array",
      description: "과목 3개 (essence, value, marketing 순서)",
      items: {
        type: "object",
        properties: {
          key: str,
          oneLine: { type: "string", description: "오늘 수업 한 줄 정리 35자 이내 (카톡용)" },
          concept: { type: "string", description: "오늘 강의 개념 설명 4~6문장. 초등학생도 알 쉬운 말, 생활 속 비유 1개" },
          example: { type: "string", description: "도화원기에 적용하면? 2~4문장. 문서의 실제 사실만" },
          whyGrow: { type: "string", description: "사업을 키우는(월 5,000만 원·확장) 데 이 개념이 왜 중요한지 1~2문장" },
          todo: {
            type: "object",
            properties: { title: str, steps: { type: "array", items: str, description: "2~4단계" } },
            required: ["title", "steps"],
            description: "오늘 30분 안에, 돈 거의 안 들이고 할 실천 1가지",
          },
          question: { type: "string", description: "오늘 잠들기 전 스스로 답해 볼 질문 1개" },
          articles: pick("아래 [기사 후보]에서 오늘 강의에 정말 도움 되는 것 0~2개. 없으면 빈 배열"),
          videos: pick("아래 [영상 후보] 또는 [이상한마케팅 영상]에서 오늘 강의에 맞는 것 1~2개. id에는 videoId"),
        },
        required: ["key", "oneLine", "concept", "example", "whyGrow", "todo", "question", "articles", "videos"],
      },
    },
  },
  required: ["tracks"],
};

export async function makeSchool({ date, weekday, lessons, materials, isanghan, avoidIds = [] }) {
  const blocks = lessons.map((l) => {
    const m = materials[l.key] ?? { news: [], videos: [] };
    const news = m.news.map((n, i) => `- id: ${l.key}-n${i} | ${n.title} | ${n.source} | ${n.publishedAt.slice(0, 10)}`).join("\n") || "(없음)";
    return `## 과목 key=${l.key} · ${l.name} (${l.no}/${l.total}강, ${l.stage} 단계${l.round > 1 ? `, ${l.round}회차 복습` : ""})
과목 목표: ${l.goal}
오늘 강의 제목: ${l.title}
[기사 후보]
${news}
[영상 후보]
${videoList(m.videos) || "(없음)"}`;
  }).join("\n\n");
  const avoid = avoidIds.length ? `\n최근 7일 안에 이미 추천한 영상(되도록 피하기): ${avoidIds.join(", ")}` : "";
  const prompt = `오늘은 ${date} (${weekday}요일)입니다.
사장님은 도화원기를 키워 '진짜 사업가'가 되는 과정을 매일 공부하고 계십니다. 세 과목을 매일 하나씩 배웁니다.
- 본질 강화: 요리·손님 경험 자체를 단단하게
- 절대가치(평판·브랜드): 손님이 리뷰·입소문·사진으로 판단하는 실제 평판. (리뷰가 넘치는 시대에는 손님이 광고보다 '경험한 사람들의 평가'로 가게를 고른다는 개념)
- 마케팅: 좋은 요리와 평판을 필요한 손님이 찾을 수 있게 알리기
순서가 중요합니다: 본질이 좋아야 평판이 쌓이고, 평판이 있어야 마케팅이 효과를 냅니다. 오늘 세 강의가 서로 어떻게 이어지는지도 자연스럽게 짚어 주세요. (세 과목은 같은 날 함께 배웁니다. "어제 배운"처럼 쓰지 마세요.)

[쓰는 법]
- 사장님은 58세, 마케팅 용어에 익숙하지 않습니다. 어려운 말(포지셔닝, 퍼널 등)은 쓰지 말거나 바로 쉬운 말로 풀어 주세요.
- 비서가 챙겨 주듯 따뜻하지만 짧게. 강의는 '기초→실전→확장' 단계에 맞는 깊이로.
- 기사·영상은 반드시 아래 후보 id만 쓰세요. 지어내지 마세요. 책 제목·저자·통계도 지어내지 마세요.
- 도화원기 숫자는 셀링포인트 문서에 있는 것만. 리뷰 개수 숫자 금지.
- 기사는 제목만 보고 고릅니다. 제목으로 내용이 확실하지 않으면 고르지 마세요.${avoid}

${blocks}

[이상한마케팅 영상] (어느 과목에든 맞으면 골라도 됨)
${videoList(isanghan) || "(없음)"}`;
  return runClaude(prompt, SCHOOL_SCHEMA, "사업가 수업");
}
