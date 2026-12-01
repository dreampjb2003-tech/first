// 미리 만들어 둔 콘텐츠 세트 (data/content/*.json). 새 세트를 만들면 아래 목록에 한 줄 추가.
import type { Content } from "./types";
import s20261201 from "@/data/content/2026-12-01.json";
import s20261201hook from "@/data/content/2026-12-01-hook.json";

export type ContentSet = Content & { date: string; note?: string };

export const CONTENT_SETS: ContentSet[] = [s20261201hook as ContentSet, s20261201 as ContentSet].sort((a, b) => b.date.localeCompare(a.date));
