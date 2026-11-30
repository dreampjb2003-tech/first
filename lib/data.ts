import { Redis } from "@upstash/redis";
import sample from "@/data/sample.json";
import type { Briefing, ArchiveItem } from "./types";

// Upstash 연결 정보가 있으면 Redis에서, 없으면 샘플 데이터로 보여준다.
function getRedis(): Redis | null {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

// 내 컴퓨터에서 미리보기: PREVIEW_FILE=out/briefing-날짜.json 으로 실행하면 그 파일을 보여줌
import { readFileSync } from "node:fs";
const SAMPLE: Briefing = process.env.PREVIEW_FILE
  ? JSON.parse(readFileSync(process.env.PREVIEW_FILE, "utf8"))
  : (sample as Briefing);

export async function getLatest(): Promise<Briefing | null> {
  const r = getRedis();
  if (!r) return SAMPLE;
  const date = await r.get<string>("briefing:latest");
  if (!date) return null;
  return getByDate(date);
}

export async function getByDate(date: string): Promise<Briefing | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const r = getRedis();
  if (!r) return date === SAMPLE.date ? SAMPLE : null;
  return (await r.get<Briefing>(`briefing:${date}`)) ?? null;
}

export async function getArchive(limit = 60): Promise<ArchiveItem[]> {
  const r = getRedis();
  if (!r) {
    return [
      { date: SAMPLE.date, headline: SAMPLE.headline },
      { date: "2026-11-29", headline: ["(샘플) 지난 브리핑은 이렇게 쌓입니다"] },
      { date: "2026-11-28", headline: ["(샘플) 날짜를 누르면 그날 브리핑이 열립니다"] },
    ];
  }
  const dates = await r.zrange<string[]>("briefing:dates", 0, limit - 1, { rev: true });
  const items: ArchiveItem[] = [];
  for (const d of dates) {
    const h = await r.get<string[]>(`briefing:headline:${d}`);
    items.push({ date: d, headline: h ?? [] });
  }
  return items;
}
