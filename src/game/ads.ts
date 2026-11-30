import type { AdKind, BossDef, Part, Rect } from './types';

export interface Ad {
  id: number;
  kind: AdKind;
  variant: number;
  /** デザイン上の大きさ（px）。画面上は scale 倍で描く */
  w: number;
  h: number;
  /** 画面上の中心（論理px） */
  x: number;
  y: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  /** 0（奥）→1（到着） */
  z: number;
  approach: number;
  age: number;
  /** ×が見えるようになったゲーム時刻 */
  xShownAt: number | null;
  countdown: number;
  corner: number;
  warpTimer: number;
  warpCd: number;
  step: number;
  rot: number;
  /** 全画面に張り付く（透明オーバーレイ） */
  flat: boolean;
  /** オーバーレイの×の位置（デザインpx） */
  fx: number;
  fy: number;
  /** 偽の×（丸い背景付き）を持つ */
  decoy: boolean;
}

export interface Hit {
  ad: Ad;
  part: Part;
}

export const TINY_TEXTS = ['今だけ！90%OFF', '本日限定 半額', 'ポイント10倍'];
export const FLEE_TEXTS = ['限定クーポン配布中', '先着100名様 無料', 'あなただけの特典'];
export const FAKE_TEXTS = [
  { title: '警告！', body: 'お使いの端末が3件のウイルスに感染しています。今すぐ駆除してください。', btn: '閉じる' },
  { title: 'おめでとうございます！', body: 'あなたは本日100万人目の訪問者です。', btn: '賞品を受け取る' },
  { title: 'ダウンロード準備完了', body: 'ファイルの準備ができました。下のボタンから保存してください。', btn: '▼ ダウンロード' },
];
export const VIDEO_TEXTS = [
  { title: '新作スマホゲーム', sub: '事前登録で10連ガチャ無料' },
  { title: '1日5分で英語ペラペラ', sub: '今なら初月0円' },
  { title: '話題の美容液', sub: '定期便で70%OFF' },
];
export const TRACK_TEXTS = ['▼ スクロールしても追ってきます', 'アプリで開くともっと便利！', '通知を許可してください'];

const SIZES: Record<Exclude<AdKind, 'overlay'>, [number, number]> = {
  tiny: [200, 64],
  flee: [240, 110],
  fakeClose: [300, 210],
  countdown: [400, 226],
  cookie: [460, 150],
  track: [300, 64],
};

export const COUNTDOWN_SECONDS = 3.5;

let nextId = 1;

export interface SpawnOpts {
  kind: AdKind;
  variant: number;
  /** 到着位置（中心） */
  tx: number;
  ty: number;
  /** 出現位置（中心） */
  sx: number;
  sy: number;
  approach: number;
  z?: number;
  rot?: number;
  /** overlay 用：フィールドの大きさ（デザインpx） */
  fieldW?: number;
  fieldH?: number;
  rand?: () => number;
  /** カウントダウン広告の無敵時間 */
  countdown?: number;
  decoy?: boolean;
}

export function createAd(o: SpawnOpts): Ad {
  const rand = o.rand ?? Math.random;
  const flat = o.kind === 'overlay';
  const [w, h] = flat ? [o.fieldW ?? 1280, o.fieldH ?? 720] : SIZES[o.kind as Exclude<AdKind, 'overlay'>];
  const z = flat ? 1 : (o.z ?? 0);
  const ad: Ad = {
    id: nextId++,
    kind: o.kind,
    variant: o.variant,
    w,
    h,
    sx: o.sx,
    sy: o.sy,
    tx: o.tx,
    ty: o.ty,
    x: o.sx + (o.tx - o.sx) * z,
    y: o.sy + (o.ty - o.sy) * z,
    z,
    approach: o.approach,
    age: 0,
    xShownAt: null,
    countdown: o.kind === 'countdown' ? (o.countdown ?? COUNTDOWN_SECONDS) : 0,
    corner: Math.floor(rand() * 4),
    warpTimer: 1.5,
    warpCd: 0,
    step: 0,
    rot: o.rot ?? 0,
    flat,
    fx: 0,
    fy: 0,
    decoy: !flat && (o.decoy ?? false) && DECOY_KINDS.includes(o.kind),
  };
  if (flat) {
    const corners: [number, number][] = [
      [24, 90],
      [w - 40, 90],
      [w - 40, h - 150],
      [24, h - 150],
    ];
    const c = corners[Math.floor(rand() * corners.length)];
    ad.fx = c[0];
    ad.fy = c[1];
  }
  return ad;
}

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);

/** 奥行きによる見た目の倍率（unit は画面の基準倍率） */
export function adScale(ad: Ad, unit: number): number {
  if (ad.flat) return unit;
  return unit * (0.3 + 0.7 * easeOut(ad.z));
}

export function adTopLeft(ad: Ad, unit: number): { left: number; top: number; s: number } {
  const s = adScale(ad, unit);
  return { left: ad.x - (ad.w * s) / 2, top: ad.y - (ad.h * s) / 2, s };
}

export function fleeCorner(ad: Ad, corner: number): Rect {
  const { w, h } = ad;
  const pos: [number, number][] = [
    [4, 3],
    [w - 16, 3],
    [w - 16, h - 15],
    [4, h - 15],
  ];
  const [x, y] = pos[((corner % 4) + 4) % 4];
  return { x, y, w: 12, h: 12 };
}

/** 広告を構成する部品。描画と当たり判定の両方がこれを使う（デザインpx・左上原点） */
const DECOY_KINDS: AdKind[] = ['tiny', 'fakeClose', 'countdown', 'track'];

/** 偽の×の位置（デザインpx）。本物の×の近くに、目立つ丸い×を置く */
export function decoyRect(ad: Ad): Rect | null {
  if (!ad.decoy) return null;
  const { w, h } = ad;
  switch (ad.kind) {
    case 'tiny':
      return { x: w - 26, y: h - 24, w: 20, h: 20 };
    case 'fakeClose':
      return { x: w - 32, y: 6, w: 24, h: 24 };
    case 'countdown':
      // 左下（タイトル文字や「詳しくはこちら」と重ならない場所）
      return ad.countdown > 0 ? null : { x: 12, y: ad.h - 40, w: 24, h: 24 };
    case 'track':
      return { x: w - 64, y: h / 2 - 11, w: 22, h: 22 };
    default:
      return null;
  }
}

export function adParts(ad: Ad): Part[] {
  const parts = baseParts(ad);
  const d = decoyRect(ad);
  if (d) parts.unshift({ role: 'fake', rect: d, tag: '偽：画像の×', decoy: true });
  return parts;
}

function baseParts(ad: Ad): Part[] {
  const { w, h } = ad;
  const body: Part = { role: 'body', rect: { x: 0, y: 0, w, h } };
  switch (ad.kind) {
    case 'tiny':
      return [{ role: 'real', rect: { x: w - 12, y: 1, w: 10, h: 10 }, tag: '極小×' }, body];
    case 'flee':
      return [{ role: 'real', rect: fleeCorner(ad, ad.corner), tag: '逃げる×' }, body];
    case 'fakeClose':
      return [
        { role: 'real', rect: { x: 6, y: 4, w: 12, h: 12 }, tag: '本物' },
        { role: 'fake', rect: { x: 20, y: h - 50, w: w - 40, h: 36 }, tag: '偽ボタン：押すと広告が増殖' },
        body,
      ];
    case 'countdown':
      if (ad.countdown > 0) {
        return [{ role: 'guard', rect: { x: 0, y: 0, w, h }, tag: `無敵 ${ad.countdown.toFixed(1)}秒` }];
      }
      return [
        { role: 'real', rect: { x: w - 30, y: 6, w: 22, h: 22 }, tag: '本物' },
        { role: 'fake', rect: { x: w - 160, y: h - 48, w: 160, h: 32 }, tag: '偽：詳しくはこちら' },
        body,
      ];
    case 'cookie': {
      const fake: Part = { role: 'fake', rect: { x: w - 200, y: h - 52, w: 180, h: 38 }, tag: '偽：すべて同意' };
      if (ad.step === 0) {
        return [{ role: 'step', rect: { x: 18, y: h - 32, w: 76, h: 18 }, tag: '①設定を管理' }, fake, body];
      }
      if (ad.step === 1) {
        return [{ role: 'step', rect: { x: 18, y: h - 44, w: 92, h: 28 }, tag: '②すべてオフ' }, fake, body];
      }
      return [{ role: 'real', rect: { x: 122, y: h - 44, w: 100, h: 28 }, tag: '③選択を保存' }, fake, body];
    }
    case 'overlay':
      return [{ role: 'real', rect: { x: ad.fx, y: ad.fy, w: 16, h: 16 }, tag: '隠れた×' }, body];
    case 'track':
      return [{ role: 'real', rect: { x: w - 14, y: 2, w: 12, h: 12 }, tag: '本物' }, body];
  }
}

const ROLE_PRIORITY: Record<Part['role'], number> = { real: 0, step: 1, fake: 2, guard: 3, body: 4 };

function inRect(px: number, py: number, r: Rect, pad: number): boolean {
  return px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;
}

/**
 * 画面座標 (px,py) を撃ったときに当たる部品。
 * ads は奥→手前の順。手前の広告から調べる。tolerance は本物の×・手順ボタンだけに効く余白（画面px）。
 */
export function hitTest(ads: Ad[], px: number, py: number, unit: number, tolerance: number): Hit | null {
  for (let i = ads.length - 1; i >= 0; i--) {
    const ad = ads[i];
    const { left, top, s } = adTopLeft(ad, unit);
    const lx = (px - left) / s;
    const ly = (py - top) / s;
    const pad = tolerance / s;
    const parts = adParts(ad).sort((a, b) => ROLE_PRIORITY[a.role] - ROLE_PRIORITY[b.role]);
    for (const part of parts) {
      const p = part.role === 'real' || part.role === 'step' ? pad : 0;
      if (inRect(lx, ly, part.rect, p)) return { ad, part };
    }
  }
  return null;
}

/** 画面上で占める面積（論理px²） */
export function adArea(ad: Ad, unit: number): number {
  const s = adScale(ad, unit);
  return ad.w * s * ad.h * s;
}

export function partCenter(ad: Ad, part: Part, unit: number): { x: number; y: number } {
  const { left, top, s } = adTopLeft(ad, unit);
  return { x: left + (part.rect.x + part.rect.w / 2) * s, y: top + (part.rect.y + part.rect.h / 2) * s };
}

// ---------------- Boss ----------------

export type BossState = 'enter' | 'countdown' | 'open' | 'hit' | 'dying';

export interface Boss {
  def: BossDef;
  phase: number;
  phases: number;
  state: BossState;
  timer: number;
  /** ×が出てからの時間 */
  openTime: number;
  w: number;
  h: number;
  x: number;
  y: number;
  zoom: number;
  enter: number;
  xShownAt: number | null;
  /** 本物の×の出る場所（BOSS_SPOTS の添字） */
  spot: number;
}

export const BOSS_W = 1040;
export const BOSS_H = 470;
export const BOSS_COUNTDOWN = [3, 2.6, 2.2];
/** PHASE 3 で×が出ている猶予（これを過ぎるとボスが迫って占有率が上がる） */
export const BOSS_LUNGE_WINDOW = 2.6;

export function createBoss(def: BossDef, x: number, y: number): Boss {
  return {
    def,
    phase: 0,
    phases: 3,
    state: 'enter',
    timer: 1.6,
    openTime: 0,
    w: BOSS_W,
    h: BOSS_H,
    x,
    y,
    zoom: 1,
    enter: 0,
    xShownAt: null,
    spot: 0,
  };
}

export function bossScale(b: Boss, unit: number): number {
  return unit * (0.4 + 0.6 * easeOut(Math.min(1, b.enter))) * b.zoom;
}

export function bossTopLeft(b: Boss, unit: number): { left: number; top: number; s: number } {
  const s = bossScale(b, unit);
  return { left: b.x - (b.w * s) / 2, top: b.y - (b.h * s) / 2, s };
}

/** フェーズごとに本物の×の場所が変わる */
/** 本物の×が出る場所：右上・左下・右下・左上 */
export const BOSS_SPOTS = 4;

export function bossRealX(b: Boss): Rect {
  const spots: Rect[] = [
    { x: b.w - 44, y: 10, w: 34, h: 34 },
    { x: 14, y: b.h - 48, w: 34, h: 34 },
    { x: b.w - 44, y: b.h - 48, w: 34, h: 34 },
    { x: 14, y: 10, w: 34, h: 34 },
  ];
  return spots[b.spot % spots.length];
}

export function bossParts(b: Boss): Part[] {
  const parts: Part[] = [];
  if (b.state === 'open') parts.push({ role: 'real', rect: bossRealX(b), tag: '本物' });
  if (b.state === 'countdown' || b.state === 'enter') {
    parts.push({ role: 'guard', rect: bossRealX(b), tag: `本物 ― ${Math.ceil(b.timer)}秒後に出現` });
  }
  const btnY = b.h - 96;
  const fakes = b.def.fakeButtons;
  parts.push({ role: 'fake', rect: { x: 56, y: btnY, w: 300, h: 58 }, tag: `偽：「${fakes[0]}」` });
  parts.push({ role: 'fake', rect: { x: 372, y: btnY, w: 220, h: 58 }, tag: `偽：「${fakes[1]}」` });
  // 画像の中の偽×
  parts.push({ role: 'fake', rect: { x: b.w - 352, y: 52, w: 30, h: 30 }, tag: '偽：画像の一部' });
  parts.push({ role: 'body', rect: { x: 0, y: 0, w: b.w, h: b.h } });
  return parts;
}

export function bossHitTest(b: Boss, px: number, py: number, unit: number, tolerance: number): Part | null {
  if (b.state === 'dying') return null;
  const { left, top, s } = bossTopLeft(b, unit);
  const lx = (px - left) / s;
  const ly = (py - top) / s;
  for (const part of bossParts(b).sort((a, c) => ROLE_PRIORITY[a.role] - ROLE_PRIORITY[c.role])) {
    const p = part.role === 'real' ? tolerance / s : 0;
    if (inRect(lx, ly, part.rect, p)) return part;
  }
  return null;
}
