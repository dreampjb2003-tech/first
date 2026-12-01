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
  content?: Content; // 오늘의 콘텐츠(복사해서 올리는 글)
  issues: string[]; // 수집·생성 중 생긴 문제 목록
};

// 오늘의 콘텐츠: AI가 쓴 게시물 초안
export type Content = {
  theme: string;
  hookStyle?: string; // 오늘의 후킹 방식
  blog: { title: string; body: string; tags: string[] }; // 네이버 블로그
  place: { body: string }; // 네이버 플레이스 소식
  daangn: { title: string; body: string }; // 당근 비즈프로필 소식
  shortVideo: { hook: string; hookOptions?: string[]; scenes: { shot: string; text: string }[]; caption: string; hashtags: string[] }; // 릴스·쇼츠
  youtube: { title: string; description: string; tags: string[] }; // 유튜브(쇼츠) 업로드용
};

export type ArchiveItem = { date: string; headline: string[] };
