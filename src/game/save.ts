import { type Cleared, betterRank } from './rules';
import type { Rank, Settings, StageId } from './types';

export interface SaveData {
  v: 1;
  cleared: Cleared;
  best: Partial<Record<StageId, number>>;
  dex: string[];
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = { sensitivity: 5, invertY: false, reduceFlash: false, mute: false };

const KEY = 'strike-x:v1';

export function emptySave(): SaveData {
  return { v: 1, cleared: {}, best: {}, dex: [], settings: { ...DEFAULT_SETTINGS } };
}

export function parseSave(raw: string | null): SaveData {
  if (!raw) return emptySave();
  try {
    const d = JSON.parse(raw) as Partial<SaveData>;
    if (d.v !== 1) return emptySave();
    return {
      v: 1,
      cleared: d.cleared ?? {},
      best: d.best ?? {},
      dex: Array.isArray(d.dex) ? d.dex.filter((x) => typeof x === 'string') : [],
      settings: { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) },
    };
  } catch {
    return emptySave();
  }
}

export function loadSave(): SaveData {
  try {
    return parseSave(localStorage.getItem(KEY));
  } catch {
    return emptySave();
  }
}

export function writeSave(d: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    // 保存できない環境（プライベートモード等）では黙って諦める
  }
}

export function recordClear(d: SaveData, stage: StageId, rank: Rank, score: number, discovered: string[]): SaveData {
  return {
    ...d,
    cleared: { ...d.cleared, [stage]: betterRank(d.cleared[stage], rank) },
    best: { ...d.best, [stage]: Math.max(d.best[stage] ?? 0, score) },
    dex: mergeDex(d.dex, discovered),
  };
}

export function mergeDex(dex: string[], discovered: string[]): string[] {
  return [...new Set([...dex, ...discovered])];
}

export function hiScore(d: SaveData): number {
  return Object.values(d.best).reduce<number>((a, b) => a + (b ?? 0), 0);
}
