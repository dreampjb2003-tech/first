// 브리핑 1회분 데이터 형식 (AI가 이 형식으로 결과를 만든다)
export type Article = {
  title: string;
  source: string;
  publishedAt: string; // ISO 날짜
  url: string; // 원문 주소
  summary: string; // 상세 요약 4~6문장
  keyPoints: string[]; // 핵심 포인트
  impact: string; // 사장님께 미치는 영향
  todo: string; // 오늘 해볼 일
};

export type Category = {
  key: string;
  name: string;
  articles: Article[];
};

export type Video = {
  title: string;
  channel: string;
  url: string;
  videoId: string;
  thumbnail?: string;
  reason: string; // 왜 오늘 이 영상인지
};

export type StepCard = {
  title: string;
  why: string;
  steps: string[];
};

// 스마트플레이스 도우미 (매주 월요일 새로 만들고, 그 주 내내 보여 줌)
export type SmartPlace = {
  weekOf: string; // 만든 날짜 (월요일)
  post: { title: string; body: string; photo: string }; // 소식 글 + 같이 올릴 사진 추천
  coupon: { name: string; condition: string; why: string }; // 쿠폰 아이디어
  todos: StepCard[]; // 이번 주 스마트플레이스 할 일 3가지
};

// 사업가 수업: 본질 강화 · 절대가치(평판·브랜드) · 마케팅, 매일 과목마다 1강
export type Material = { title: string; source: string; url: string; takeaway: string; videoId?: string; thumbnail?: string };
export type SchoolTrack = {
  key: "essence" | "value" | "marketing" | string;
  name: string;
  no: number; // 몇 번째 강의
  total: number;
  stage: string; // 기초·실전·확장
  round: number; // 몇 회차(12강을 다 돌면 2회차 복습)
  title: string; // 강의 제목
  oneLine: string;
  concept: string;
  example: string; // 도화원기에 적용하면
  whyGrow: string; // 사업을 키우는 데 왜 중요한가
  todo: { title: string; steps: string[] };
  question: string;
  articles: Material[];
  videos: Material[];
};

export type Briefing = {
  date: string; // YYYY-MM-DD (한국 날짜)
  generatedAt: string;
  isSample?: boolean;
  headline: string[]; // 오늘의 핵심 3가지 (카톡에도 사용)
  goalAction: StepCard; // 월 5,000만 원 목표를 위한 오늘의 한 수
  categories: Category[]; // 분야별 뉴스
  marketing: {
    tip: StepCard;
    videos: Video[];
  };
  growth: {
    lesson: { topic: string; title: string; body: string; apply: string[] };
    articles: Article[];
    videos: Video[];
  };
  smartplace?: SmartPlace;
  school?: SchoolTrack[];
  issues: string[]; // 수집·생성 중 생긴 문제 목록
};

export type ArchiveItem = { date: string; headline: string[] };
