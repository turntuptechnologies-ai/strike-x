import type { Rank, RunStats, StageId } from './types';

export const PENALTY_SCORE = 500;
export const PENALTY_OCCUPANCY = 15;
export const JUST_WINDOW = 0.4;
export const JUST_BONUS = 300;
export const MAX_BOMBS = 3;

/** 5コンボごとに倍率 +0.5（上限 ×5） */
export function comboMultiplier(combo: number): number {
  return Math.min(5, 1 + Math.floor(Math.max(0, combo) / 5) * 0.5);
}

/** 本物の×に命中したときの得点。combo は命中前の値。 */
export function strikeScore(combo: number, just: boolean): number {
  return Math.round(100 * comboMultiplier(combo)) + (just ? JUST_BONUS : 0);
}

export function applyPenalty(score: number, amount = PENALTY_SCORE): number {
  return Math.max(0, score - amount);
}

export function accuracy(stats: Pick<RunStats, 'shots' | 'hits'>): number {
  if (stats.shots === 0) return 0;
  return stats.hits / stats.shots;
}

export function rankFor(stats: Pick<RunStats, 'shots' | 'hits' | 'misclicks'>): Rank {
  const acc = accuracy(stats);
  if (stats.misclicks === 0 && acc >= 0.8) return 'S';
  if (stats.misclicks <= 2 && acc >= 0.65) return 'A';
  if (stats.misclicks <= 5 && acc >= 0.45) return 'B';
  return 'C';
}

export function titleFor(rank: Rank, stats: Pick<RunStats, 'misclicks' | 'justStrikes'>): { title: string; note: string } {
  if (rank === 'S' && stats.misclicks === 0) {
    return { title: '閉じる職人', note: '偽ボタンに一度も騙されなかった' };
  }
  if (stats.justStrikes >= 5) {
    return { title: 'スキップの鬼', note: `出現の瞬間に ${stats.justStrikes} 回撃ち抜いた` };
  }
  switch (rank) {
    case 'S':
    case 'A':
      return { title: '広告ハンター', note: 'ほとんどの罠を見抜いた' };
    case 'B':
      return { title: '見習い閉じ屋', note: 'ときどき広告サイトに飛ばされた' };
    default:
      return { title: 'クリック常連客', note: '広告主からの感謝状が届きそうだ' };
  }
}

const RANK_ORDER: Rank[] = ['C', 'B', 'A', 'S'];
export function rankAtLeast(rank: Rank | undefined, min: Rank): boolean {
  if (!rank) return false;
  return RANK_ORDER.indexOf(rank) >= RANK_ORDER.indexOf(min);
}

export function betterRank(a: Rank | undefined, b: Rank): Rank {
  if (!a) return b;
  return RANK_ORDER.indexOf(a) >= RANK_ORDER.indexOf(b) ? a : b;
}

export type Cleared = Partial<Record<StageId, Rank>>;

export function isUnlocked(id: StageId, cleared: Cleared): boolean {
  switch (id) {
    case 's1':
      return true;
    case 's2a':
      return cleared.s1 !== undefined;
    case 's2b':
      return rankAtLeast(cleared.s1, 'A');
    case 's3':
      return cleared.s2a !== undefined || cleared.s2b !== undefined;
    case 's4':
      return cleared.s3 !== undefined;
  }
}

/** クリア後に案内する次のステージ（解放済みで未クリアのものを優先） */
export function nextStage(current: StageId, cleared: Cleared): StageId | null {
  const order: StageId[] = ['s1', 's2a', 's2b', 's3', 's4'];
  const after = order.slice(order.indexOf(current) + 1);
  const fresh = after.find((id) => isUnlocked(id, cleared) && cleared[id] === undefined);
  if (fresh) return fresh;
  return after.find((id) => isUnlocked(id, cleared)) ?? null;
}

export function bombsAfterCombo(bombs: number, prevCombo: number, combo: number, every = 20): number {
  // every コンボごとにボムを1つ補充
  if (Math.floor(combo / every) > Math.floor(prevCombo / every)) return Math.min(MAX_BOMBS, bombs + 1);
  return bombs;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
