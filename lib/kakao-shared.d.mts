export const KAUTH: string;
export const KAPI: string;
export const TOKEN_KEY: string;
export function siteUrl(): string;
export function toStored(j: any, prev?: any): any;
export function sendBriefingWithToken(token: string, b: any): Promise<string>;
export function getAccessToken(): Promise<string>;
