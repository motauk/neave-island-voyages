export const HERO_BASENAME: string;
export const HERO_ORDER: string[];
export function pickHero(files: string[]): { file: string; fallback: string; warning: string | null };
export function renderModule(picked: { file: string; fallback: string }): string;
