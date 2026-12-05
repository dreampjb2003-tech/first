"use client";
import { useState } from "react";
import { analyze, makeReplies } from "@/lib/reply";
import CopyButton from "./CopyButton";

export default function ReplyHelper() {
  const [text, setText] = useState("");
  const [forceNeg, setForceNeg] = useState(false);
  const [shown, setShown] = useState<{ label: string; text: string }[] | null>(null);
  const [found, setFound] = useState<string>("");

  function make() {
    if (!text.trim()) return;
    const a = analyze(text);
    const bits = [
      a.negative || forceNeg ? "😟 아쉬운 리뷰" : "😊 좋은 리뷰",
      ...a.menus.map((m) => `🍽 ${m}`),
      a.occasion ? `👥 ${a.occasion}` : "",
      ...a.issues.map((i) => `⚠️ ${i.key}`),
    ].filter(Boolean);
    setFound(bits.join("  "));
    setShown(makeReplies(text, forceNeg));
  }

  return (
    <>
      <div className="card">
        <ol className="steps" style={{ fontSize: 17 }}>
          <li>스마트플레이스에서 손님 <b>리뷰 글</b>을 복사합니다.</li>
          <li>아래 칸에 <b>붙여넣기</b> 합니다.</li>
          <li><b>답글 만들기</b>를 누르고, 마음에 드는 답글을 <b>복사</b>합니다.</li>
        </ol>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="예) 회식으로 왔는데 꿔바로우랑 바지락볶음 정말 맛있었어요. 사장님도 친절하세요!"
          rows={6}
          style={{ width: "100%", fontSize: 17, padding: 14, borderRadius: 10, border: "2px solid var(--line)", background: "var(--card)", color: "var(--text)", lineHeight: 1.6, boxSizing: "border-box" }}
        />
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 16, margin: "10px 0" }}>
          <input type="checkbox" checked={forceNeg} onChange={(e) => setForceNeg(e.target.checked)} style={{ width: 22, height: 22 }} />
          아쉬운(불만) 리뷰예요
        </label>
        <button type="button" className="btn" onClick={make} style={{ width: "100%", border: 0, fontSize: 18, cursor: "pointer" }}>
          ✍️ 답글 만들기
        </button>
        {text && (
          <button type="button" onClick={() => { setText(""); setShown(null); setForceNeg(false); }} style={{ background: "none", border: 0, color: "var(--muted)", fontSize: 15, cursor: "pointer" }}>
            지우고 새 리뷰 넣기
          </button>
        )}
      </div>

      {shown && (
        <>
          <p className="muted" style={{ margin: "4px 2px 10px" }}>찾은 것: {found}</p>
          {shown.map((r) => (
            <div className="card" key={r.label}>
              <h2 style={{ marginTop: 0 }}>{r.label}</h2>
              <div className="sp-body">{r.text}</div>
              <CopyButton text={r.text} label="이 답글 복사하기" />
            </div>
          ))}
          <p className="muted small">💡 손님 이름이나 메뉴를 한두 글자 고쳐서 올리면 더 정성스러워 보여요.</p>
        </>
      )}
    </>
  );
}
