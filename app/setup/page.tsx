export const dynamic = "force-dynamic";

export default function Setup() {
  return (
    <main className="wrap">
      <header className="top">
        <p className="brand">도화원기 브리핑</p>
        <h1>카카오톡 연결하기</h1>
      </header>
      <div className="card">
        <ol className="steps" style={{ fontSize: 17 }}>
          <li>카카오 개발자 사이트에서 <b>REST API 키</b> 옆 <b>복사</b> 버튼을 누릅니다.</li>
          <li>아래 칸을 누르고 <b>붙여넣기</b>(Ctrl+V) 합니다. <span className="muted">(이미 한 번 넣으셨으면 비워 두셔도 됩니다)</span></li>
          <li><b>카카오 연결하기</b> 버튼을 누릅니다.</li>
          <li>카카오 동의 화면에서 <b>카카오톡 메시지 전송</b>에 체크하고 <b>동의하고 계속하기</b>를 누릅니다.</li>
        </ol>
        <form method="post" action="/api/kakao/setup" style={{ marginTop: 16 }}>
          <input
            name="key"
            type="password"
            autoComplete="off"
            placeholder="여기에 REST API 키 붙여넣기"
            style={{ width: "100%", fontSize: 18, padding: 14, borderRadius: 10, border: "2px solid var(--line)", background: "var(--card)", color: "var(--text)" }}
          />
          <button type="submit" className="btn" style={{ width: "100%", border: 0, fontSize: 18, marginTop: 12, cursor: "pointer" }}>
            카카오 연결하기
          </button>
        </form>
        <p className="muted small">키는 화면에 보이지 않게 가려지고, 비공개 저장소에만 저장됩니다.</p>
      </div>
      <div className="card">
        <h2 style={{ fontSize: 20, marginTop: 0 }}>시험 카톡 보내기</h2>
        <p style={{ fontSize: 17 }}>이미 연결하셨다면 이 단추를 눌러 보세요. 카카오톡 <b>&apos;나와의 채팅&apos;</b>으로 브리핑이 바로 옵니다.</p>
        <form method="post" action="/api/kakao/test">
          <button type="submit" className="btn" style={{ width: "100%", border: 0, fontSize: 18, cursor: "pointer" }}>
            시험 카톡 보내기
          </button>
        </form>
      </div>
    </main>
  );
}
