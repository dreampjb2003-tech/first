// 리뷰 답글 도우미: 리뷰 글을 읽고 답글 3가지를 만든다 (AI 없이, 정해진 문장 조합)
// 사실은 docs/selling-points.md 기준만 사용. 금지: "빨리 나온다", 리뷰 숫자, 경쟁사 언급.

const MENUS: [string, string[]][] = [
  ["탕수육", ["탕수육"]],
  ["꿔바로우", ["꿔바로우", "꿔바"]],
  ["깐풍가지", ["깐풍가지", "가지"]],
  ["깐풍기", ["깐풍기"]],
  ["라조기", ["라조기"]],
  ["멘보샤", ["멘보샤", "멘보사"]],
  ["칠리새우", ["칠리새우"]],
  ["마파새우", ["마파새우"]],
  ["향라왕새우", ["향라왕새우", "왕새우"]],
  ["바지락볶음", ["바지락볶음", "바지락 볶음"]],
  ["동파육", ["동파육"]],
  ["마파두부", ["마파두부"]],
  ["토마토계란볶음", ["토마토"]],
  ["누룽지탕", ["누룽지"]],
  ["짬뽕전골", ["전골"]],
  ["백짬뽕탕", ["백짬뽕"]],
  ["짬뽕", ["짬뽕"]],
  ["짜장면", ["짜장"]],
  ["볶음밥", ["볶음밥"]],
  ["군만두", ["만두", "교자"]],
  ["꽃빵", ["꽃빵"]],
  ["연태고량주", ["연태", "고량주"]],
  ["하이볼", ["하이볼"]],
];

const OCCASIONS: [string, string[]][] = [
  ["회식", ["회식", "직장", "팀원", "부서"]],
  ["송년 모임", ["송년", "연말"]],
  ["동호회 모임", ["동호회", "동창", "모임", "단체"]],
  ["생일", ["생일", "기념일"]],
  ["가족 식사", ["가족", "부모님", "아이", "애들"]],
  ["데이트", ["데이트", "여자친구", "남자친구", "와이프", "남편", "아내"]],
  ["친구 모임", ["친구"]],
];

const PRAISE: [string, string[]][] = [
  ["친절", ["친절", "응대", "서비스 좋"]],
  ["분위기", ["분위기", "인테리어", "아늑"]],
  ["양", ["양 많", "양이 많", "푸짐", "넉넉"]],
  ["불향", ["불향", "불맛", "웍"]],
];

// 아쉬운 점 → 사과 문장
const ISSUES: [string, string[], string][] = [
  ["시간", ["늦", "오래 걸", "기다", "느리"], "요리가 나오기까지 기다리시게 해서 죄송합니다. 모든 요리를 주문 후 웍으로 만들다 보니 바쁜 시간엔 늦어질 때가 있었습니다. 주문 순서를 더 꼼꼼히 챙기겠습니다."],
  ["간", ["짜", "싱겁", "달아", "너무 달", "느끼", "기름"], "간이 입에 맞지 않으셨다니 죄송합니다. 말씀하신 점은 주방장님께 바로 전했습니다."],
  ["맛", ["맛없", "별로", "실망", "그저 그"], "기대하신 맛을 드리지 못해 정말 죄송합니다. 도화원기는 맛이 없으면 100% 환불해 드리고 있으니, 다음엔 그 자리에서 꼭 말씀해 주세요."],
  ["친절", ["불친절", "퉁명", "무시", "기분 나"], "응대가 불편하셨다니 진심으로 죄송합니다. 직원 모두와 다시 이야기 나누고 고치겠습니다."],
  ["온도", ["식었", "차갑", "미지근"], "요리가 따뜻하게 나가지 못해 죄송합니다. 나가는 순서와 온도를 더 챙기겠습니다."],
  ["가격", ["비싸", "가격이 좀", "가성비"], "가격이 부담되셨다니 죄송합니다. 여럿이 오시면 1인 기준 가격이 내려가는 인원별 세트도 있으니 다음엔 참고해 주세요."],
  ["자리", ["좁", "시끄", "불편", "춥", "덥"], "자리가 불편하셨다니 죄송합니다. 매장 환경을 더 살피겠습니다."],
  ["위생", ["머리카락", "이물", "벌레", "더럽", "위생"], "위생 때문에 불쾌하셨다니 정말 죄송합니다. 주방과 홀을 바로 다시 점검했습니다."],
];

const NEG_WORDS = ["아쉽", "아쉬", "별로", "실망", "다신", "다시는", "최악", "그닥", "글쎄"];

export type Analysis = {
  menus: string[];
  occasion: string | null;
  praise: string[];
  issues: { key: string; sorry: string }[];
  negative: boolean;
};

const has = (t: string, words: string[]) => words.some((w) => t.includes(w));

export function analyze(text: string): Analysis {
  const t = text.replace(/\s+/g, " ");
  const menus: string[] = [];
  for (const [name, words] of MENUS) {
    if (menus.length >= 2) break;
    if (has(t, words) && !menus.some((m) => name.includes(m) || m.includes(name))) menus.push(name);
  }
  const occasion = OCCASIONS.find(([, w]) => has(t, w))?.[0] ?? null;
  const praise = PRAISE.filter(([, w]) => has(t, w)).map(([k]) => k);
  // "불친절"이 "친절" 칭찬으로 잡히지 않게
  const issues = ISSUES.filter(([, w]) => has(t, w)).map(([key, , sorry]) => ({ key, sorry }));
  const finalPraise = issues.some((i) => i.key === "친절") ? praise.filter((p) => p !== "친절") : praise;
  const negative = issues.length > 0 || has(t, NEG_WORDS);
  return { menus, occasion, praise: finalPraise, issues: issues.slice(0, 2), negative };
}

function josa(word: string, withBatchim: string, without: string) {
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return without;
  return (c - 0xac00) % 28 ? withBatchim : without;
}

export function makeReplies(text: string, forceNegative = false): { label: string; text: string }[] {
  const a = analyze(text);
  const and = (xs: string[]) => (xs.length === 2 ? `${xs[0]}${josa(xs[0], "과", "와")} ${xs[1]}` : xs.join(""));
  const menu = and(a.menus);
  const menuObj = menu ? `${menu}${josa(a.menus[a.menus.length - 1], "을", "를")}` : "";
  const occ = a.occasion;

  if (a.negative || forceNegative) {
    const sorry = a.issues.length
      ? a.issues.map((i) => i.sorry).join(" ")
      : "기대에 미치지 못한 부분이 있었다니 죄송합니다. 말씀해 주신 점은 주방과 홀에 바로 전했습니다.";
    return [
      {
        label: "① 짧게",
        text: `소중한 의견 남겨 주셔서 감사합니다. ${sorry}\n다음에 다시 오시면 더 나은 모습 보여 드리겠습니다. - 도화원기 드림`,
      },
      {
        label: "② 정성껏",
        text: `${occ ? `${occ} 자리로 ` : ""}도화원기를 찾아 주셨는데 불편을 드려 마음이 무겁습니다.\n${sorry}\n저희는 중국인 주방장 부부가 직접 운영하는 작은 가게라, 손님 한 분 한 분의 말씀을 크게 듣습니다. 솔직하게 적어 주셔서 감사합니다.`,
      },
      {
        label: "③ 다시 오시게",
        text: `솔직한 리뷰 감사합니다. ${sorry}\n다음 방문 때 직원에게 이 리뷰를 말씀해 주시면 더 신경 써서 모시겠습니다. 다시 한번 기회를 주시면 감사하겠습니다. 🙏`,
      },
    ];
  }

  const praiseLine = a.praise.includes("불향")
    ? "주문이 들어오면 그때 웍을 달궈 만드는데, 그 맛을 알아봐 주셔서 기쁩니다."
    : a.praise.includes("친절")
      ? "친절하다고 해 주셔서 직원들도 힘이 납니다."
      : a.praise.includes("분위기")
        ? "편하게 즐기셨다니 다행입니다."
        : a.praise.includes("양")
          ? "넉넉하게 드셨다니 저희도 기쁩니다."
          : "맛있게 드셨다니 정말 기쁩니다.";

  const menuLine = menu ? `${menuObj} 좋게 봐 주셔서 감사합니다. 주방장님께 꼭 전하겠습니다.` : "";
  const occLine = occ
    ? occ === "회식" || occ === "송년 모임" || occ === "동호회 모임"
      ? `${occ} 장소로 도화원기를 골라 주셔서 감사합니다. 6명 이상 모임은 인원별 세트로 메뉴 고민 없이 준비해 드리고, 최대 약 35명까지 함께하실 수 있어요.`
      : `${occ}${josa(occ, "을", "를")} 도화원기에서 해 주셔서 감사합니다.`
    : "";

  return [
    {
      label: "① 짧게",
      text: `와 주셔서 반가웠습니다! ${menuLine || praiseLine}\n또 뵙겠습니다. 😊 - 도화원기 드림`,
    },
    {
      label: "② 정성껏",
      text: [`좋은 리뷰 정말 감사합니다. ${praiseLine}`, menuLine, occLine, "10년 중식 기술의 중국인 주방장 부부가 매일 정성껏 만들겠습니다."]
        .filter(Boolean)
        .join("\n"),
    },
    {
      label: "③ 다시 오시게",
      text: [
        `리뷰 남겨 주셔서 힘이 납니다! ${menuLine || praiseLine}`,
        occ === "회식" || occ === "송년 모임" || occ === "동호회 모임"
          ? "다음 모임도 네이버 예약으로 미리 말씀해 주시면 자리와 세트를 준비해 두겠습니다."
          : `다음엔 다른 요리도 맛보러 꼭 들러 주세요. ${and(["바지락볶음", "동파육", "꿔바로우", "깐풍가지"].filter((m) => !a.menus.includes(m)).slice(0, 2))}도 자신 있습니다.`,
        "언제든 반갑게 맞이하겠습니다. 🙏",
      ].join("\n"),
    },
  ];
}
