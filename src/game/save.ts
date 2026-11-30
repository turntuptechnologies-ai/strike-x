import { type Cleared, betterRank } from './rules';
import type { Difficulty, Rank, Settings, StageId } from './types';

export interface Records {
  cleared: Cleared;
  best: Partial<Record<StageId, number>>;
}

export interface SaveData {
  v: 1;
  cleared: Cleared;
  best: Partial<Record<StageId, number>>;
  dex: string[];
  settings: Settings;
  /** HARD の記録（NORMAL は cleared / best） */
  hard: Records;
  /** ルートマップで選んでいる難易度 */
  difficulty: Difficulty;
}

export const DEFAULT_SETTINGS: Settings = { sensitivity: 5, invertY: false, reduceFlash: false, mute: false };

const KEY = 'strike-x:v1';

export function emptySave(): SaveData {
  return { v: 1, cleared: {}, best: {}, dex: [], settings: { ...DEFAULT_SETTINGS }, hard: { cleared: {}, best: {} }, difficulty: 'normal' };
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
      hard: { cleared: d.hard?.cleared ?? {}, best: d.hard?.best ?? {} },
      difficulty: d.difficulty === 'hard' ? 'hard' : 'normal',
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

export function records(d: SaveData, difficulty: Difficulty): Records {
  return difficulty === 'hard' ? d.hard : { cleared: d.cleared, best: d.best };
}

export function recordClear(
  d: SaveData,
  stage: StageId,
  rank: Rank,
  score: number,
  discovered: string[],
  difficulty: Difficulty = 'normal',
): SaveData {
  const r = records(d, difficulty);
  const next: Records = {
    cleared: { ...r.cleared, [stage]: betterRank(r.cleared[stage], rank) },
    best: { ...r.best, [stage]: Math.max(r.best[stage] ?? 0, score) },
  };
  const base = { ...d, dex: mergeDex(d.dex, discovered) };
  return difficulty === 'hard' ? { ...base, hard: next } : { ...base, ...next };
}

/** ルート解放の判定に使うクリア状況（NORMAL と HARD の良い方のランク） */
export function progressCleared(d: SaveData): Cleared {
  const out: Cleared = { ...d.cleared };
  for (const [id, rank] of Object.entries(d.hard.cleared) as [StageId, Rank][]) {
    out[id] = betterRank(out[id], rank);
  }
  return out;
}

export function mergeDex(dex: string[], discovered: string[]): string[] {
  return [...new Set([...dex, ...discovered])];
}

export function hiScore(d: SaveData, difficulty: Difficulty = 'normal'): number {
  return Object.values(records(d, difficulty).best).reduce<number>((a, b) => a + (b ?? 0), 0);
}
