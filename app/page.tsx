import BriefingView from "@/components/Briefing";
import { getLatest } from "@/lib/data";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function Home() {
  const b = await getLatest();
  if (!b) {
    return (
      <main className="wrap empty">
        <h1>아직 브리핑이 없습니다</h1>
        <p className="muted">첫 브리핑이 만들어지면 여기에 보입니다.</p>
        <Link href="/archive">지난 브리핑</Link>
      </main>
    );
  }
  return <BriefingView b={b} />;
}
