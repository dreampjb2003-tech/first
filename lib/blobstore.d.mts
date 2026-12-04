export function hasStore(): boolean;
export function getJSON<T = any>(pathname: string): Promise<T | null>;
export function putJSON(pathname: string, data: unknown): Promise<void>;
export const P: { index: string; briefing: (d: string) => string; kakaoToken: string; ytHistory: string; smartplace: string };
export function getKakaoKey(): Promise<string | null>;
