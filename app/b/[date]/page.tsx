import BriefingView from "@/components/Briefing";
import { getByDate } from "@/lib/data";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ByDate({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const b = await getByDate(date);
  if (!b) notFound();
  return <BriefingView b={b} />;
}
