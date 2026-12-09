# 도화원기 브리핑 봇 — 진행 기록

사장님(코딩 처음)과 함께 만드는 '카톡 브리핑 봇'. 쉬운 한국어로 한 단계씩 진행한다.
**최상위 기준 자료: `docs/selling-points.md` (도화원기 셀링포인트 마스터 문서)**: AI 해설은 이 문서 기준, 문서에 없는 숫자 금지.
**사장님 = 도화원기 김포본점(김포 장기동 수제 중식요리주점) 운영자.** 상권·경쟁 조사 대화 기록은 `docs/market-research.md`에 날짜별로 추가한다.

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
- [x] 6-준비: 카카오 콘솔(사장님) → KAKAO_REST_API_KEY를 Vercel 환경변수 + GitHub Secrets에. 카카오 콘솔에 사이트 도메인 https://dohwa-briefing.vercel.app, 리다이렉트 URI https://dohwa-briefing.vercel.app/api/kakao/callback 등록 → 사장님이 /api/kakao/login 열어 연결
- [x] 6. 카톡 발송 (12/4 사장님 휴대폰 나와의 채팅 도착 확인. 원인: 다른 계정 + 메시지 동의 체크 누락)
- [ ] 7. GitHub Actions 매일 자동 실행 (Secrets: CLAUDE_CODE_OAUTH_TOKEN, BLOB_READ_WRITE_TOKEN, KAKAO_REST_API_KEY)
- [ ] 8. 실사용 후 다듬기
- [x] /setup에 '시험 카톡 보내기' 단추(1분 1회). 토큰 갱신은 `lib/kakao-shared.mjs`의 getAccessToken 공통. 연결 고장(갱신 실패) 시 또는 같은 키를 붙여넣으면 다시 연결 허용, 카카오 로그인은 prompt=login(QR로 휴대폰 계정 고르기)
  - GitHub Actions 실패 원인: Secrets 3개 모두 비어 있음(Not logged in). 카카오 키는 Blob에 있어 Secret 불필요. CLAUDE_CODE_OAUTH_TOKEN, BLOB_READ_WRITE_TOKEN 필요
- [x] 스마트플레이스 도우미(사장님 기능 1순위): 매주 월요일(또는 `--smartplace`, 7일 지나면) AI가 소식 글·쿠폰 아이디어·할 일 3개 → Blob `smartplace/latest.json`, 브리핑에 `smartplace`로 붙여 그 주 내내 표시, [글 복사하기] 단추. 네이버는 자동 글쓰기 불가 → 사장님이 붙여넣기
  - [x] 리뷰 답글 도우미 `/reply` (12/5): AI 없이 `lib/reply.ts` 규칙으로 메뉴·모임·불만(시간·간·맛·친절·온도·가격·자리·위생) 찾아 답글 3가지(짧게/정성껏/다시 오시게) + 복사 단추. 브리핑 스마트플레이스 칸에 링크
  - 다음 후보: 숫자 기록장(주 1회 유입·예약·매출), 경쟁점 모니터링
- [x] 사업가 수업 (12/9, 사장님 요청: "본질강화·절대가치·마케팅 3가지를 매일 배워 사업가가 되는 과정, 비서처럼 웹에서 자료 찾아 올려줘")
  - `lib/curriculum.json` 3과목×12강(기초4·실전4·확장4), 2026-12-10 시작, 매일 과목마다 1강, 12강 뒤 복습(자료는 새로). 강의 제목·검색어는 이 파일만 고치면 됨
  - `scripts/lib/school.mjs` 강의별 구글 뉴스(30일)·유튜브 검색 → `makeSchool`(ai.mjs)이 개념·도화원기 적용·성장 이유·오늘 실천·질문·자료 선택. 뉴스 해설과 동시에 실행(약 26초)
  - 화면: 맨 위 '사업가 수업' 칸(실천 체크는 휴대폰 저장), `/school` 전체 순서. 브리핑 데이터 `school`
  - 다음 후보: 카톡 3줄에 수업 한 줄 넣기, 지난 수업 모아보기
- 메뉴 설명 초안 2차: `docs/menu-descriptions.md` (POS 사진 기준 전체 메뉴·세트 2~8인). 매장 POS는 **POSBANK**. ❓ 4인 세트 POS 74,900원 vs 셀링포인트 문서 74,000원 확인 중
- 사장님: 58세, 인터넷 느림 → 초등학생 수준 쉬운 말, 예시, 한 번에 한 단계, 사진(스크린샷)으로 확인
- 사장님 대화 패턴(12/5 사장님 요청으로 정리): 큰 목표부터 물음 → 숫자로 단계 나눠 답하기 / 현장 감각 정확(원가·손님 반응·네이버 제약을 먼저 앎) → 사장님 정보를 우선 반영 / 짧은 말·오타 → 뜻을 한 줄로 확인 / 화면 사진이 가장 잘 통함 / 주제를 빨리 옮김 → 답 끝에 '남은 일' 짚기 / 계정·설정 단계에서 막힘 → 한 클릭씩
- 남은 일(12/5): GitHub Secrets 2개(자동 실행), 플레이스 광고 화면 사진, 키워드 3개 교체(술집→장기동술집, 중식당→장기동중국집, 장기역→장기역술집) 후 2주 뒤 확인, 면사리 메뉴 가격, 메뉴 ❓ 항목
