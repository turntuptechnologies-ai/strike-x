export type AdKind = 'tiny' | 'flee' | 'fakeClose' | 'countdown' | 'cookie' | 'overlay' | 'track';
export type StageId = 's1' | 's2a' | 's2b' | 's3' | 's4';
export type Rank = 'S' | 'A' | 'B' | 'C';
export type Difficulty = 'normal' | 'hard';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** real = 本物の×, step = クッキー設定の正しい手順, fake = 偽ボタン, guard = 無敵中, body = 広告本体 */
export type PartRole = 'real' | 'step' | 'fake' | 'guard' | 'body';

export interface Part {
  role: PartRole;
  rect: Rect;
  /** スキャナーで見えるラベル */
  tag?: string;
  /** 広告画像に描かれた偽の×（丸い背景付きで描く） */
  decoy?: boolean;
}

export interface SpawnRule {
  kind: AdKind;
  weight: number;
  /** ステージ開始から何秒後に出現しはじめるか */
  from?: number;
}

export interface BossDef {
  id: string;
  name: string;
  headline: string;
  body: string;
  /** 大きくて目立つ偽ボタン */
  fakeButtons: string[];
  accent: [string, string];
}

export interface StageDef {
  id: StageId;
  no: string;
  name: string;
  desc: string;
  stars: number;
  duration: number;
  /** 出現間隔 [開始時, 終了時] 秒 */
  interval: [number, number];
  maxAds: number;
  pool: SpawnRule[];
  boss: BossDef;
  grid: string;
  sky: [string, string];
  unlockText: string;
  map: { x: number; y: number };
}

export interface RunStats {
  shots: number;
  hits: number;
  kills: number;
  misclicks: number;
  maxCombo: number;
  score: number;
  occupancy: number;
  justStrikes: number;
  discovered: string[];
}

export interface Settings {
  sensitivity: number;
  invertY: boolean;
  reduceFlash: boolean;
  mute: boolean;
}
