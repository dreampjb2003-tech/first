import ReplyHelper from "@/components/ReplyHelper";

export const metadata = { title: "리뷰 답글 도우미 · 도화원기" };

export default function ReplyPage() {
  return (
    <main className="wrap">
      <header className="top">
        <p className="brand">도화원기 브리핑</p>
        <h1>리뷰 답글 도우미</h1>
      </header>
      <ReplyHelper />
    </main>
  );
}
