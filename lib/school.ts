import curriculum from "./curriculum.json";

export const CURRICULUM = curriculum;

// 날짜 → 오늘 몇 번째 강의인지 (scripts/lib/school.mjs 와 같은 계산)
export function lessonIndex(date: string) {
  const days = Math.floor((Date.parse(date) - Date.parse(curriculum.startDate)) / 864e5);
  const n = curriculum.tracks[0].lessons.length;
  return { idx: ((days % n) + n) % n, round: Math.floor(Math.max(days, 0) / n) + 1, started: days >= 0 };
}

export function kstToday() {
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
}
