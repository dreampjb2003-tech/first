# 도화원기 브리핑 봇 — 진행 기록

사장님(코딩 처음)과 함께 만드는 '카톡 브리핑 봇'. 쉬운 한국어로 한 단계씩 진행한다.
**최상위 기준 자료: `docs/selling-points.md` (도화원기 셀링포인트 마스터 문서)**: AI 해설은 이 문서 기준, 문서에 없는 숫자 금지.

## 무엇을 만드나
- 매일 아침 7시쯤 카톡 '나와의 채팅'으로 핵심 3가지 + [전문보기] 버튼
- [전문보기] → 휴대폰용 대시보드(다크모드): 3줄 요약 / 월 5,000만 원 목표 '오늘의 한 수' / 분야별 뉴스(지역 상권·업종 트렌드·원가·정책·지원금·플랫폼·마케팅·업계 동향) / 마케팅(팁·영상 3개·참고 채널·필수 도구) / **사장님 성장**(오늘의 사장 공부·경영 성장 뉴스·성장 영상) / 지난 브리핑
- 사장님 목표: 월매출 2,000만 → 5,000만 원. 우선순위: 단체 모임 → 평일 손님 → 2인 세트 → 인스타

## 확정된 결정
- 뉴스: 구글 뉴스 RSS(키 없음, 최근 2일), news.google.com 주소 → 원문 주소 변환. 대시보드엔 AI 요약 + 원문 링크만(저작권). 분야별 후보 20건 제한.
- 유튜브: 검색 결과 페이지 파싱(키 없음). AI는 실제 검색된 영상 중에서만 선택.
  - '이상한마케팅'(@isanghan_marketing) 별도 검색('이상한마케팅', '이상한마케팅 업종+마케팅'), 채널명 정확히 일치만 후보. 프로그램이 마지막에 1개 강제 포함, 최근 7일 추천 영상 피하기. 없으면 비우고 issues에 기록.
  - 참고할 채널 맨 앞은 항상 이상한마케팅 (`lib/config.ts`).
- 사장님 성장: 경영 주제 순환(숫자 읽기·원가·사람·세무·브랜딩·시스템화·확장 등). 책 추천은 AI가 지어낼 위험이 있어 제외.
- AI: `claude -p --output-format json --json-schema`, 모델 sonnet, 구독 토큰 CLAUDE_CODE_OAUTH_TOKEN. `--bare` 쓰지 말 것.
- 자동 실행: GitHub Actions 예약 (KST 6:30쯤 시작 → 7시 전후 도착; 무료 예약은 지연 가능)
- 대시보드: Next.js(루트 폴더) → Vercel 무료 (https://dohwa-briefing.vercel.app, 프로젝트 dohwa-briefing, GitHub main 푸시 시 자동 배포)
- 저장소: **Upstash 대신 Vercel Blob(비공개, dohwa-store, icn1)** ← Upstash는 사장님 약관 동의가 계속 막혀 변경(2026-11-30). 가입·동의 불필요, 무료. 토큰 BLOB_READ_WRITE_TOKEN (Vercel 환경변수엔 자동 등록됨, GitHub Secrets엔 사장님이 넣어야 함)
- 카톡: 카카오 '나에게 보내기'(REST API 키 1개), 리스트 템플릿 + [전문보기], 실패 시 텍스트로 재발송, 토큰 자동 갱신
- **작업 환경이 클라우드라서** 키는 메모장 파일 대신 GitHub Secrets / Vercel 환경변수 화면에 사장님이 직접 붙여넣음. 카카오 첫 로그인은 배포된 사이트의 '카카오 연결' 페이지에서. `claude setup-token`은 사장님 PC에서 실행(토큰이 화면에 찍히지 않게). 키 값은 절대 채팅 요청·출력 금지.

- **오늘의 콘텐츠**(12/1 추가): 매일 주제 순환(`CONTENT_THEMES`)으로 네이버 블로그·플레이스 소식·당근 비즈프로필·릴스/쇼츠 대본·유튜브 제목/설명을 AI가 작성 → 대시보드 '오늘의 콘텐츠' 탭에서 [복사] 후 붙여넣기. 네이버·당근은 공식 자동 게시 수단이 없고 PC 매크로는 약관 위반 위험이라 복사 방식. 인스타(릴스)·유튜브 자동 업로드는 다음 단계(사장님 계정 연결 필요). 손님용 글엔 '내부 사업 판단' 숫자(매출·수익률·평균 결제) 금지, 가짜 후기 금지.

## 코드 구조
- `app/` 페이지: `/` 최신, `/b/[날짜]` 특정 날짜, `/archive` 지난 브리핑
- `components/Briefing.tsx` 화면, `app/globals.css` 디자인(라이트/다크)
- `lib/types.ts` 브리핑 데이터 형식, `lib/config.ts` 고정 링크(채널·도구·분야), `lib/data.ts` 읽기(Blob 없거나 첫 브리핑 전이면 샘플), `lib/blobstore.mjs` Blob 읽기/쓰기
- `data/sample.json` 샘플 데이터 (`PREVIEW_FILE=out/briefing-날짜.json`으로 실행하면 실제 결과 미리보기)
- `scripts/run.mjs` 매일 실행 본체 (`--no-kakao`면 카톡 생략). 결과는 `out/`(git 제외)와 Redis에 저장
- `scripts/lib/queries.mjs` 뉴스·유튜브 검색어, 사장 공부 주제 ← 검색어 고칠 땐 여기만
- `scripts/lib/news.mjs` 구글 뉴스 RSS + 원문 주소 변환(batchexecute) + 본문 1,800자 발췌(AI 입력용, 저장 안 함)
- `scripts/lib/youtube.mjs` 유튜브 검색 페이지 파싱(3회 재시도)
- `scripts/lib/ai.mjs` claude -p 호출(뉴스 2묶음 병렬 + 종합 1회), 셀링포인트 문서를 시스템 프롬프트에 포함, `--tools ""`, 임시 폴더에서 실행
- `scripts/lib/kakao.mjs` + `lib/kakao-shared.mjs` 카톡 발송·토큰 갱신, `app/api/kakao/login|callback` 첫 연결(이미 연결돼 있으면 덮어쓰기 차단)
- `.github/workflows/daily-briefing.yml` 매일 UTC 21:30(KST 6:30) + 수동 실행 버튼
- 이 클라우드 세션에서 Node fetch는 `NODE_USE_ENV_PROXY=1` 필요(GitHub Actions에선 불필요)
- Blob 경로: `index.json`({latest, dates[{date,headline}]}), `briefings/{날짜}.json`, `kakao/token.json`, `yt-history.json`

## 진행 상황
- [x] 0. 계획 확인 (사장님 OK + '사장님 성장' 섹션 추가 요청)
- [x] 1. 샘플 대시보드: 빌드 성공, 휴대폰 화면(390px) 라이트/다크 스크린샷 확인, 가로 넘침 없음
- [x] 2. 실제 뉴스 수집: 8개 분야 모두 후보 20건, 원문 주소 변환 성공. 0건 검색어(김포 장기동, 인스타그램 마케팅 자영업 등)는 교체함. 블로그·해외(.vn) 제외. 구글이 연속 검색 시 503/429 → 재시도·간격 추가
  - 이 시험 환경에선 신문사 접속이 막혀 본문 읽기 0건 → GitHub Actions에서 확인 필요
- [x] 3. 유튜브 수집: 이상한마케팅 30 / 일반 25 / 성장 15 후보
- [x] 4. AI 요약: 전체 약 1분(뉴스 21초 + 종합 19초), 기사 9건 선정, 해설이 도화원기 사실 기준으로 구체적. AI가 고른 기사 주소는 나중에 원문으로 변환하도록 수정
- [x] 카톡 발송 코드·자동 실행 설정 파일 작성 (실제 발송은 키 받은 뒤 확인)
- [x] GitHub 연결 완료, main에 합침(사장님 허락)
- [x] 5. Vercel 배포(CLI 로그인은 기기 승인 방식) + Blob 저장소 연결, 11/30 브리핑 업로드 완료
- [ ] 6-준비: 카카오 콘솔(사장님) → KAKAO_REST_API_KEY를 Vercel 환경변수 + GitHub Secrets에. 카카오 콘솔에 사이트 도메인 https://dohwa-briefing.vercel.app, 리다이렉트 URI https://dohwa-briefing.vercel.app/api/kakao/callback 등록 → 사장님이 /api/kakao/login 열어 연결
- [ ] 6. 카톡 발송
- [ ] 7. GitHub Actions 매일 자동 실행 ← 12/1 확인: 예약 실행 기록 0건, 수동 실행은 Secrets 3개 모두 비어 있어 AI 단계에서 실패(Not logged in). 시작 시 누락 키 안내 추가 (Secrets: CLAUDE_CODE_OAUTH_TOKEN, BLOB_READ_WRITE_TOKEN, KAKAO_REST_API_KEY)
- [ ] 8. 실사용 후 다듬기
- [x] 9-1. 오늘의 콘텐츠 글 자동 작성 + 대시보드 복사 버튼 (`scripts/lib/ai.mjs` makeContent, `components/ContentStudio.tsx`), 시험 생성 24초
- [x] 9-1b. `/content` 콘텐츠 페이지(저장된 세트 `data/content/*.json` + `lib/content-sets.ts`에 한 줄 등록, 최신 브리핑의 자동 콘텐츠도 표시). 12/1 세트는 사장님 업로드 문서(8/23)+마스터 문서 기준 수작업
- [x] 9-1c. 날마다: `/content`가 최근 14일 브리핑의 자동 콘텐츠 + 저장 세트를 최신순으로 표시, 카톡에 [오늘 콘텐츠] 버튼(콘텐츠 있을 때)
- [x] 9-1d. 후킹 강화: `HOOK_STYLES`  7개(공감·반전·과정 공개·걱정 해결·비교·결과 장면·질문)를 주제 8개와 다른 주기로 순환, 릴스 첫 자막 후보 3개 중 1개 선택, 거짓 후킹 금지·꺼낸 걱정은 증거로 답하기
- [ ] 9-2. 사진·영상 올리면 릴스/쇼츠 자동 편집(자막)
- [ ] 9-3. 인스타 릴스·유튜브 쇼츠 자동 업로드 (인스타 프로페셔널 계정+페북 페이지, 구글 클라우드 YouTube API 필요. 유튜브는 구글 심사 전엔 비공개 업로드만)
