import type { AdKind, BossDef, Difficulty, StageDef, StageId } from './types';

export interface EnemyInfo {
  no: string;
  name: string;
  kind: string;
  desc: string;
  tip: string;
}

export const ENEMIES: Record<AdKind, EnemyInfo> = {
  tiny: {
    no: '001',
    name: '極小バッテン',
    kind: 'ザコ',
    desc: '×がわずか数ピクセル。背景と同化した薄い灰色。',
    tip: 'スキャナーの拡大レンズで精密射撃',
  },
  flee: {
    no: '002',
    name: '逃げバッテン',
    kind: '回避型',
    desc: '照準が近づくと×が四隅をワープする。動きは時計回り。',
    tip: '次の角に先回りして待ち撃ち',
  },
  fakeClose: {
    no: '003',
    name: 'ニセ閉じる',
    kind: 'トラップ',
    desc: '大きな「閉じる」は実は広告リンク。撃つと分裂する。',
    tip: '本物は左上の小さな×',
  },
  countdown: {
    no: '004',
    name: 'カウントダウン',
    kind: 'アーマー',
    desc: '動画広告。カウント中は無敵で、×は最後に出現する。',
    tip: '出現した瞬間を狙えば JUST STRIKE',
  },
  cookie: {
    no: '005',
    name: 'クッキーの壁',
    kind: 'シールド',
    desc: '「設定を管理」は灰色の小さな文字で隅に隠れている。',
    tip: '設定を管理 → すべてオフ → 選択を保存 の3連射',
  },
  overlay: {
    no: '006',
    name: '透明オーバーレイ',
    kind: 'ステルス',
    desc: '画面全体に見えないリンク。どこを撃っても誘導される。',
    tip: 'スキャナーで可視化してから、隠れた×を撃つ',
  },
  track: {
    no: '007',
    name: '追尾バナー',
    kind: '妨害型',
    desc: 'スクロールしても照準の下に回り込んで視界をふさぐ。',
    tip: '動きが止まった瞬間に右上の×',
  },
};

export const ENEMY_ORDER: AdKind[] = ['tiny', 'flee', 'fakeClose', 'countdown', 'cookie', 'overlay', 'track'];

const BOSS_INTERSTITIAL: BossDef = {
  id: 'boss-interstitial',
  name: 'フルスクリーン・インタースティシャル',
  headline: 'スマホの容量、\nまだ足りてますか？',
  body: '今すぐ「スーパークリーナーPRO」で\n不要ファイルを一括削除',
  fakeButtons: ['無料でインストール', '✕ 閉じる'],
  accent: ['#6b2bd9', '#ff3b6b'],
};

const BOSS_READMORE: BossDef = {
  id: 'boss-readmore',
  name: '「続きを読む」の壁',
  headline: '本日のおすすめレシピ\nふわとろオムライス',
  body: 'ここから先は会員限定です。\n続きを読むには登録してください',
  fakeButtons: ['続きを読む ▼', '会員登録（無料）'],
  accent: ['#ff8a3d', '#ffcc00'],
};

const BOSS_AUTOPLAY: BossDef = {
  id: 'boss-autoplay',
  name: '自動再生の大渦',
  headline: '次の動画まで\nあと少し…',
  body: '音声付きで自動再生されます。\nこのまま続けて視聴しますか？',
  fakeButtons: ['▶ 続けて再生', '広告をスキップ'],
  accent: ['#2b2b6b', '#6b2b4b'],
};

const BOSS_INFINITE: BossDef = {
  id: 'boss-infinite',
  name: '無限スクロールまとめ',
  headline: '【衝撃】このあと\nまさかの展開に…',
  body: '続きは次のページで！\n（全38ページ）',
  fakeButtons: ['次のページへ ▶', 'もっと見る'],
  accent: ['#e53935', '#ff8a3d'],
};

const BOSS_DOWNLOAD: BossDef = {
  id: 'boss-download',
  name: '偽ダウンロード要塞',
  headline: 'ファイルの準備が\n完了しました',
  body: '下のボタンからダウンロードしてください\n（高速ダウンローダー推奨）',
  fakeButtons: ['▼ DOWNLOAD', '▼ 高速DL'],
  accent: ['#2e7d32', '#4de3ff'],
};

export const STAGES: StageDef[] = [
  {
    id: 's1',
    no: '1',
    name: 'ニュースサイト上空',
    desc: '記事の合間にバナーと警告ポップアップが降りそそぐ。まずはここで本物の×を見極めろ。',
    stars: 1,
    duration: 55,
    interval: [2.4, 1.5],
    maxAds: 4,
    pool: [
      { kind: 'tiny', weight: 3 },
      { kind: 'fakeClose', weight: 3 },
      { kind: 'countdown', weight: 2, from: 12 },
      { kind: 'cookie', weight: 1, from: 28 },
    ],
    boss: BOSS_INTERSTITIAL,
    grid: '#4de3ff',
    sky: ['#3a1d6e', '#140c38'],
    unlockText: '最初から',
    map: { x: 150, y: 380 },
  },
  {
    id: 's2a',
    no: '2-A',
    name: 'レシピサイト渓谷',
    desc: 'レシピ本文にたどり着くまでの長い前置き。その両岸に広告がびっしり並ぶ谷を抜けろ。',
    stars: 2,
    duration: 60,
    interval: [2.1, 1.3],
    maxAds: 5,
    pool: [
      { kind: 'tiny', weight: 3 },
      { kind: 'flee', weight: 3 },
      { kind: 'track', weight: 2, from: 15 },
      { kind: 'fakeClose', weight: 2 },
    ],
    boss: BOSS_READMORE,
    grid: '#ffcc00',
    sky: ['#4a2a10', '#1a0c20'],
    unlockText: 'STAGE 1 をクリア',
    map: { x: 390, y: 230 },
  },
  {
    id: 's2b',
    no: '2-B',
    name: '無料動画の海',
    desc: '再生ボタンを押すたびに広告が流れる海。カウントダウンの終わりを待って撃ち抜け。',
    stars: 3,
    duration: 60,
    interval: [2.0, 1.2],
    maxAds: 5,
    pool: [
      { kind: 'countdown', weight: 4 },
      { kind: 'fakeClose', weight: 2 },
      { kind: 'tiny', weight: 2 },
      { kind: 'flee', weight: 1, from: 20 },
    ],
    boss: BOSS_AUTOPLAY,
    grid: '#b6ff5c',
    sky: ['#0d3a4a', '#0a0826'],
    unlockText: 'STAGE 1 を A ランク以上でクリア',
    map: { x: 390, y: 530 },
  },
  {
    id: 's3',
    no: '3',
    name: 'まとめブログ雲海',
    desc: '透明なオーバーレイが雲のように漂う。撃つ前に、まずスキャナーで見えない罠を探せ。',
    stars: 4,
    duration: 65,
    interval: [1.9, 1.1],
    maxAds: 6,
    pool: [
      { kind: 'overlay', weight: 1, from: 8 },
      { kind: 'flee', weight: 2 },
      { kind: 'track', weight: 2 },
      { kind: 'cookie', weight: 2 },
      { kind: 'tiny', weight: 2 },
    ],
    boss: BOSS_INFINITE,
    grid: '#ff8a3d',
    sky: ['#3a1d4e', '#100a2a'],
    unlockText: 'STAGE 2-A か 2-B をクリア',
    map: { x: 620, y: 380 },
  },
  {
    id: 's4',
    no: '4',
    name: 'フリーソフトDL要塞',
    desc: '本物のダウンロードボタンはどれだ。すべての罠が待ち受ける最終要塞。',
    stars: 5,
    duration: 70,
    interval: [1.7, 0.95],
    maxAds: 7,
    pool: [
      { kind: 'fakeClose', weight: 3 },
      { kind: 'countdown', weight: 2 },
      { kind: 'flee', weight: 2 },
      { kind: 'track', weight: 2 },
      { kind: 'cookie', weight: 1 },
      { kind: 'overlay', weight: 1, from: 15 },
      { kind: 'tiny', weight: 2 },
    ],
    boss: BOSS_DOWNLOAD,
    grid: '#ff5c7a',
    sky: ['#4a1030', '#14061a'],
    unlockText: 'STAGE 3 をクリア',
    map: { x: 820, y: 380 },
  },
];

export const ROUTES: [StageId, StageId][] = [
  ['s1', 's2a'],
  ['s1', 's2b'],
  ['s2a', 's3'],
  ['s2b', 's3'],
  ['s3', 's4'],
];

export function stageById(id: StageId): StageDef {
  const s = STAGES.find((st) => st.id === id);
  if (!s) throw new Error(`unknown stage ${id}`);
  return s;
}

/** 図鑑の全項目（ザコ7種＋ボス5体） */
export const DEX_TOTAL = ENEMY_ORDER.length + STAGES.length;

/** 難易度ごとの調整値。エンジンはここから値を読む */
export interface DifficultyMod {
  label: string;
  /** 出現間隔の倍率 */
  interval: number;
  maxAdsBonus: number;
  /** 接近にかかる時間の倍率（小さいほど速い） */
  approach: number;
  penaltyScore: number;
  penaltyOccupancy: number;
  childrenFake: number;
  childrenBody: number;
  /** 画面占有率の上がり方の倍率 */
  occupancyRate: number;
  tolerance: number;
  touchTolerance: number;
  justWindow: number;
  countdown: number;
  warpEvery: number;
  warpCooldown: number;
  trackSpeed: number;
  bombs: number;
  bombEvery: number;
  scanDrain: number;
  scanRegen: number;
  bossCountdown: [number, number, number];
  /** PHASE 1・2 で×が出ている時間 */
  bossOpen: number;
  /** PHASE 3（HARD は全フェーズ）で×が出ている時間 */
  bossLunge: number;
  bossLungeAll: boolean;
  bossRandomX: boolean;
  continues: number;
  scoreMult: number;
  /** 偽の×を混ぜる */
  decoys: boolean;
}

export const DIFFICULTY: Record<Difficulty, DifficultyMod> = {
  normal: {
    label: 'NORMAL',
    interval: 1,
    maxAdsBonus: 0,
    approach: 1,
    penaltyScore: 500,
    penaltyOccupancy: 15,
    childrenFake: 3,
    childrenBody: 1,
    occupancyRate: 1,
    tolerance: 7,
    touchTolerance: 14,
    justWindow: 0.4,
    countdown: 3.5,
    warpEvery: 1.6,
    warpCooldown: 0.55,
    trackSpeed: 120,
    bombs: 2,
    bombEvery: 20,
    scanDrain: 32,
    scanRegen: 14,
    bossCountdown: [3, 2.6, 2.2],
    bossOpen: 4.5,
    bossLunge: 2.6,
    bossLungeAll: false,
    bossRandomX: false,
    continues: 2,
    scoreMult: 1,
    decoys: false,
  },
  hard: {
    label: 'HARD',
    interval: 0.62,
    maxAdsBonus: 2,
    approach: 0.7,
    penaltyScore: 1000,
    penaltyOccupancy: 20,
    childrenFake: 4,
    childrenBody: 2,
    occupancyRate: 1.4,
    tolerance: 4,
    touchTolerance: 10,
    justWindow: 0.25,
    countdown: 2.5,
    warpEvery: 1.0,
    warpCooldown: 0.3,
    trackSpeed: 190,
    bombs: 1,
    bombEvery: 30,
    scanDrain: 45,
    scanRegen: 10,
    bossCountdown: [2.2, 1.8, 1.5],
    bossOpen: 2.2,
    bossLunge: 1.6,
    bossLungeAll: true,
    bossRandomX: true,
    continues: 1,
    scoreMult: 1.5,
    decoys: true,
  },
};
