import { readFileSync } from "node:fs";
import sample from "@/data/sample.json";
import { hasStore, getJSON, P } from "./blobstore.mjs";
import type { Briefing, ArchiveItem } from "./types";

// 저장소(Vercel Blob)가 연결돼 있으면 거기서, 아니면 샘플로 보여준다.
// 내 컴퓨터 미리보기: PREVIEW_FILE=out/briefing-날짜.json
const SAMPLE: Briefing = process.env.PREVIEW_FILE
  ? JSON.parse(readFileSync(process.env.PREVIEW_FILE, "utf8"))
  : (sample as Briefing);

type Index = { latest: string; dates: ArchiveItem[] };

async function getIndex(): Promise<Index | null> {
  try {
    return await getJSON<Index>(P.index);
  } catch {
    return null;
  }
}

export async function getLatest(): Promise<Briefing | null> {
  if (!hasStore()) return SAMPLE;
  const idx = await getIndex();
  if (!idx?.latest) return SAMPLE; // 첫 브리핑 전에는 샘플
  return getByDate(idx.latest);
}

export async function getByDate(date: string): Promise<Briefing | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (!hasStore()) return date === SAMPLE.date ? SAMPLE : null;
  try {
    return await getJSON<Briefing>(P.briefing(date));
  } catch {
    return null;
  }
}

export async function getArchive(): Promise<ArchiveItem[]> {
  if (!hasStore()) {
    return [
      { date: SAMPLE.date, headline: SAMPLE.headline },
      { date: "2026-11-29", headline: ["(샘플) 지난 브리핑은 이렇게 쌓입니다"] },
    ];
  }
  return (await getIndex())?.dates ?? [];
}
