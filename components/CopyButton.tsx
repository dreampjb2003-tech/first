"use client";
import { useState } from "react";

// 누르면 글을 복사하고 "복사됐어요" 표시 (휴대폰·PC 모두)
export default function CopyButton({ text, label = "글 복사하기" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 2500);
  }
  return (
    <button type="button" className="btn copy" onClick={copy}>
      {done ? "✅ 복사됐어요! 스마트플레이스에 붙여넣기 하세요" : `📋 ${label}`}
    </button>
  );
}
