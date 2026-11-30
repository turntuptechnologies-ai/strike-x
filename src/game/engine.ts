import {
  type Ad,
  type Boss,
  BOSS_SPOTS,
  adArea,
  adParts,
  adTopLeft,
  bossHitTest,
  bossRealX,
  bossTopLeft,
  createAd,
  createBoss,
  fleeCorner,
  hitTest,
  partCenter,
} from './ads';
import { DIFFICULTY, type DifficultyMod, ENEMIES } from './config';
import {
  applyPenalty,
  bombsAfterCombo,
  clamp,
  strikeScore,
} from './rules';
import type { AdKind, Difficulty, RunStats, StageDef } from './types';

export type Phase = 'intro' | 'waves' | 'boss' | 'clear' | 'over';
export type Sfx = 'shoot' | 'strike' | 'just' | 'step' | 'guard' | 'penalty' | 'bomb' | 'warning' | 'bossHit' | 'clear' | 'over' | 'spawn';

export interface FloatText {
  text: string;
  x: number;
  y: number;
  color: string;
  t: number;
  life: number;
  size: number;
}

export interface Laser {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  t: number;
  life: number;
}

export interface Banner {
  title: string;
  sub: string;
  color: string;
  t: number;
  life: number;
}

export interface GameHooks {
  sfx?: (s: Sfx) => void;
  onClear?: (stats: RunStats) => void;
  onGameOver?: (stats: RunStats) => void;
}

export interface GameOptions {
  touch?: boolean;
  /** これまでに図鑑に載っている項目 */
  known?: Iterable<string>;
  rand?: () => number;
  hooks?: GameHooks;
  difficulty?: Difficulty;
}

export const SCAN_MAX = 100;
const INTRO_TIME = 2.2;

export class Game {
  readonly stage: StageDef;
  readonly difficulty: Difficulty;
  readonly mod: DifficultyMod;
  W = 1280;
  H = 720;
  unit = 1;
  portrait = false;
  touch: boolean;
  rand: () => number;
  hooks: GameHooks;

  t = 0;
  phase: Phase = 'intro';
  phaseTime = 0;
  ads: Ad[] = [];
  boss: Boss | null = null;

  score = 0;
  combo = 0;
  maxCombo = 0;
  bombs = 2;
  occupancy = 0;
  scanEnergy = SCAN_MAX;
  scanning = false;
  scanWanted = false;
  shots = 0;
  hits = 0;
  kills = 0;
  misclicks = 0;
  justStrikes = 0;
  continues = 2;

  reticle = { x: 640, y: 300 };
  shipX = 640;
  /** 誤クリック後の操作不能時間 */
  lock = 0;
  penaltyWin = 0;
  flash = 0;
  shake = 0;
  bombFx = 0;

  floats: FloatText[] = [];
  lasers: Laser[] = [];
  particles: Particle[] = [];
  banner: Banner | null = null;

  private spawnTimer = 1;
  private known: Set<string>;
  private seenThisRun = new Set<string>();
  discovered: string[] = [];
  private resumePhase: Phase = 'waves';

  constructor(stage: StageDef, opts: GameOptions = {}) {
    this.stage = stage;
    this.touch = opts.touch ?? false;
    this.rand = opts.rand ?? Math.random;
    this.hooks = opts.hooks ?? {};
    this.known = new Set(opts.known ?? []);
    this.difficulty = opts.difficulty ?? 'normal';
    this.mod = DIFFICULTY[this.difficulty];
    this.bombs = this.mod.bombs;
    this.continues = this.mod.continues;
    const hard = this.difficulty === 'hard';
    this.banner = {
      title: hard ? `STAGE ${stage.no} HARD` : `STAGE ${stage.no}`,
      sub: stage.name,
      color: hard ? '#ff5c7a' : '#4de3ff',
      t: 0,
      life: INTRO_TIME,
    };
  }

  resize(W: number, H: number): void {
    const first = this.W === 1280 && this.H === 720 && this.t === 0;
    const rx = this.W > 0 ? W / this.W : 1;
    const ry = this.H > 0 ? H / this.H : 1;
    this.W = W;
    this.H = H;
    this.portrait = H > W;
    this.unit = this.portrait ? Math.min(W / 560, H / 900) : Math.min(W / 1280, H / 720);
    if (first) {
      this.reticle = { x: W / 2, y: H * 0.4 };
      this.shipX = W / 2;
      return;
    }
    for (const ad of this.ads) {
      if (ad.flat) {
        ad.x = W / 2;
        ad.y = H / 2;
        ad.w = W / this.unit;
        ad.h = H / this.unit;
        continue;
      }
      ad.x *= rx;
      ad.y *= ry;
      ad.tx *= rx;
      ad.ty *= ry;
      ad.sx *= rx;
      ad.sy *= ry;
    }
    if (this.boss) {
      this.boss.x = W / 2;
      this.boss.y = this.bossY();
    }
    this.reticle.x *= rx;
    this.reticle.y *= ry;
    this.shipX *= rx;
  }

  get horizonY(): number {
    return this.H * (this.portrait ? 0.52 : 0.54);
  }

  get shipY(): number {
    return this.H - (this.portrait ? 150 : 110) * this.unit;
  }

  get tolerance(): number {
    return this.touch ? this.mod.touchTolerance : this.mod.tolerance;
  }

  get controllable(): boolean {
    return (this.phase === 'waves' || this.phase === 'boss') && this.lock <= 0;
  }

  private bossY(): number {
    return this.H * (this.portrait ? 0.42 : 0.46);
  }

  private sfx(s: Sfx): void {
    this.hooks.sfx?.(s);
  }

  stats(): RunStats {
    return {
      shots: this.shots,
      hits: this.hits,
      kills: this.kills,
      misclicks: this.misclicks,
      maxCombo: this.maxCombo,
      score: this.score,
      occupancy: Math.round(this.occupancy),
      justStrikes: this.justStrikes,
      discovered: [...this.discovered],
    };
  }

  // ---------------- input ----------------

  aim(x: number, y: number): void {
    this.reticle.x = clamp(x, 0, this.W);
    this.reticle.y = clamp(y, 0, this.H);
  }

  setScan(on: boolean): void {
    this.scanWanted = on;
  }

  fire(x?: number, y?: number): void {
    if (x !== undefined && y !== undefined) this.aim(x, y);
    if (!this.controllable) return;
    const px = this.reticle.x;
    const py = this.reticle.y;
    this.shots++;
    this.lasers.push({ x0: this.shipX, y0: this.shipY - 40 * this.unit, x1: px, y1: py, t: 0 });
    this.sfx('shoot');

    const hit = hitTest(this.ads, px, py, this.unit, this.tolerance);
    if (hit) {
      const { ad, part } = hit;
      switch (part.role) {
        case 'real':
          this.strike(ad, partCenter(ad, part, this.unit));
          return;
        case 'step':
          this.hits++;
          ad.step++;
          this.score += 50;
          this.bumpCombo();
          this.float(ad.step === 1 ? '①設定を開いた' : '②すべてオフ', px, py - 10, '#4de3ff', 16);
          this.sfx('step');
          return;
        case 'guard':
          this.float('GUARD', px, py - 10, '#9aa5d6', 16);
          this.sfx('guard');
          return;
        case 'fake':
          this.penalty(px, py, ad.kind === 'overlay' ? 1 : this.mod.childrenFake);
          return;
        case 'body':
          this.penalty(px, py, this.mod.childrenBody);
          return;
      }
    }
    if (this.boss && this.phase === 'boss') {
      const part = bossHitTest(this.boss, px, py, this.unit, this.tolerance);
      if (part) {
        if (part.role === 'real') this.strikeBoss(px, py);
        else if (part.role === 'guard') {
          this.float('まだ出ていない', px, py - 10, '#9aa5d6', 16);
          this.sfx('guard');
        } else this.penalty(px, py, 2);
        return;
      }
    }
    // 何もない所を撃った：コンボは切れない
    this.spark(px, py, '#b6ff5c', 4);
  }

  bomb(): void {
    if (!this.controllable || this.bombs <= 0) return;
    this.bombs--;
    for (const ad of this.ads) {
      const c = ad.flat ? { x: this.W / 2, y: this.H / 2 } : { x: ad.x, y: ad.y };
      this.spark(c.x, c.y, '#4de3ff', 10);
      this.score += 10;
    }
    const n = this.ads.length;
    this.ads = [];
    this.occupancy = Math.max(0, this.occupancy - 10);
    this.bombFx = 1;
    this.float(`ADBLOCK! ${n}件ブロック`, this.W / 2, this.H * 0.3, '#4de3ff', 26);
    this.sfx('bomb');
  }

  continueGame(): boolean {
    if (this.phase !== 'over' || this.continues <= 0) return false;
    this.continues--;
    this.ads = [];
    this.occupancy = 50;
    this.combo = 0;
    this.lock = 1;
    this.phase = this.resumePhase;
    this.banner = { title: 'CONTINUE', sub: `のこり ${this.continues}`, color: '#4de3ff', t: 0, life: 1.6 };
    return true;
  }

  // ---------------- update ----------------

  update(dt: number): void {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.phaseTime += dt;
    this.lock = Math.max(0, this.lock - dt);
    this.penaltyWin = Math.max(0, this.penaltyWin - dt);
    this.flash = Math.max(0, this.flash - dt * 2.5);
    this.shake = Math.max(0, this.shake - dt * 3);
    this.bombFx = Math.max(0, this.bombFx - dt * 1.6);

    // スキャナー
    const canScan = this.phase !== 'clear' && this.phase !== 'over';
    // 使い切った直後は少し溜まるまで再起動しない
    this.scanning = this.scanWanted && canScan && (this.scanning ? this.scanEnergy > 0 : this.scanEnergy >= 8);
    if (this.scanning) {
      this.scanEnergy = Math.max(0, this.scanEnergy - this.mod.scanDrain * dt);
      if (this.scanEnergy <= 0) this.scanning = false;
    } else this.scanEnergy = Math.min(SCAN_MAX, this.scanEnergy + this.mod.scanRegen * dt);

    // 自機は照準を追う
    const follow = 1 - Math.exp(-10 * dt);
    this.shipX += (clamp(this.reticle.x, 60 * this.unit, this.W - 60 * this.unit) - this.shipX) * follow;

    this.updateFx(dt);

    switch (this.phase) {
      case 'intro':
        if (this.phaseTime >= INTRO_TIME) this.setPhase('waves');
        break;
      case 'waves': {
        const progress = clamp(this.phaseTime / this.stage.duration, 0, 1);
        this.spawnTick(dt, progress, this.stage.maxAds + this.mod.maxAdsBonus, 1);
        if (this.phaseTime >= this.stage.duration) this.startBoss();
        break;
      }
      case 'boss':
        this.spawnTick(dt, 1, Math.max(2, this.stage.maxAds - 3) + this.mod.maxAdsBonus, 1.9);
        this.updateBoss(dt);
        break;
      case 'clear':
      case 'over':
        break;
    }

    if (this.phase === 'waves' || this.phase === 'boss') {
      this.updateAds(dt);
      this.updateOccupancy(dt);
    }
  }

  private setPhase(p: Phase): void {
    this.phase = p;
    this.phaseTime = 0;
  }

  private startBoss(): void {
    this.setPhase('boss');
    this.boss = createBoss(this.stage.boss, this.W / 2, this.bossY());
    this.boss.spot = this.nextBossSpot(this.boss);
    this.banner = { title: 'WARNING', sub: `BOSS ― ${this.stage.boss.name}`, color: '#ff5c7a', t: 0, life: 2.4 };
    this.discover(this.stage.boss.id);
    this.sfx('warning');
  }

  private spawnTick(dt: number, progress: number, max: number, slow: number): void {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    const [a, b] = this.stage.interval;
    this.spawnTimer = (a + (b - a) * progress) * slow * this.mod.interval * (0.8 + this.rand() * 0.4);
    if (this.ads.length >= max) return;
    const elapsed = this.phase === 'waves' ? this.phaseTime : this.stage.duration;
    const hasOverlay = this.ads.some((ad) => ad.flat);
    const pool = this.stage.pool.filter(
      (r) => (r.from ?? 0) <= elapsed && !(r.kind === 'overlay' && (hasOverlay || this.phase === 'boss')),
    );
    if (pool.length === 0) return;
    const total = pool.reduce((s, r) => s + r.weight, 0);
    let roll = this.rand() * total;
    let kind: AdKind = pool[0].kind;
    for (const r of pool) {
      roll -= r.weight;
      if (roll <= 0) {
        kind = r.kind;
        break;
      }
    }
    this.spawn(kind);
  }

  spawn(kind: AdKind, near?: { x: number; y: number }, z = 0): Ad {
    const variant = Math.floor(this.rand() * 3);
    const ad = createAd({
      kind,
      variant,
      tx: 0,
      ty: 0,
      sx: this.W / 2,
      sy: this.horizonY,
      approach: (1.4 + this.rand() * 0.8) * this.mod.approach,
      countdown: this.mod.countdown,
      decoy: this.mod.decoys,
      z,
      rot: near ? (this.rand() - 0.5) * 0.3 : 0,
      fieldW: this.W / this.unit,
      fieldH: this.H / this.unit,
      rand: this.rand,
    });
    if (ad.flat) {
      ad.x = ad.sx = ad.tx = this.W / 2;
      ad.y = ad.sy = ad.ty = this.H / 2;
      ad.xShownAt = this.t;
    } else {
      const pos = this.pickTarget(ad, near);
      ad.tx = pos.x;
      ad.ty = pos.y;
      if (near) {
        ad.sx = near.x;
        ad.sy = near.y;
      } else {
        // 地平線の上、少し左右に散らして出す
        ad.sx = this.W / 2 + (ad.tx - this.W / 2) * 0.25;
        ad.sy = this.horizonY - 20 * this.unit;
      }
      ad.x = ad.sx + (ad.tx - ad.sx) * ad.z;
      ad.y = ad.sy + (ad.ty - ad.sy) * ad.z;
    }
    this.ads.push(ad);
    this.sortAds();
    this.introduce(kind);
    return ad;
  }

  private pickTarget(ad: Ad, near?: { x: number; y: number }): { x: number; y: number } {
    const hw = (ad.w * this.unit) / 2;
    const hh = (ad.h * this.unit) / 2;
    const m = 12 * this.unit;
    const topLimit = (this.portrait ? 110 : 90) * this.unit;
    const bottomLimit = this.H - (this.portrait ? 190 : 120) * this.unit;
    const minX = Math.min(this.W / 2, m + hw);
    const maxX = Math.max(this.W / 2, this.W - m - hw);
    const minY = Math.min((topLimit + bottomLimit) / 2, topLimit + hh);
    const maxY = Math.max((topLimit + bottomLimit) / 2, bottomLimit - hh);
    let best = { x: this.W / 2, y: (minY + maxY) / 2 };
    let bestScore = Infinity;
    for (let i = 0; i < 8; i++) {
      const c = near
        ? {
            x: clamp(near.x + (this.rand() - 0.5) * 420 * this.unit, minX, maxX),
            y: clamp(near.y + (this.rand() - 0.5) * 260 * this.unit, minY, maxY),
          }
        : { x: minX + (maxX - minX) * this.rand(), y: minY + (maxY - minY) * this.rand() };
      let overlap = 0;
      for (const o of this.ads) {
        if (o.flat) continue;
        const ox = Math.max(0, Math.min(c.x + hw, o.tx + (o.w * this.unit) / 2) - Math.max(c.x - hw, o.tx - (o.w * this.unit) / 2));
        const oy = Math.max(0, Math.min(c.y + hh, o.ty + (o.h * this.unit) / 2) - Math.max(c.y - hh, o.ty - (o.h * this.unit) / 2));
        overlap += ox * oy;
      }
      if (overlap < bestScore) {
        bestScore = overlap;
        best = c;
      }
      if (overlap === 0) break;
    }
    return best;
  }

  private sortAds(): void {
    // 奥→手前、オーバーレイは最前面
    this.ads.sort((a, b) => (a.flat ? 1 : 0) - (b.flat ? 1 : 0) || a.z - b.z || a.id - b.id);
  }

  private introduce(key: AdKind): void {
    if (this.seenThisRun.has(key)) return;
    this.seenThisRun.add(key);
    const info = ENEMIES[key];
    if (!this.known.has(key)) {
      this.discover(key);
      this.banner = { title: `NEW! ${info.name}`, sub: `攻略：${info.tip}`, color: '#ffcc00', t: 0, life: 3.2 };
    } else if (key === 'overlay') {
      this.banner = { title: '透明オーバーレイ検知', sub: this.touch ? '長押しでスキャン' : '[Shift] か 右クリック長押しでスキャン', color: '#ff8a3d', t: 0, life: 2.6 };
    }
  }

  private discover(key: string): void {
    if (this.known.has(key) || this.discovered.includes(key)) return;
    this.discovered.push(key);
  }

  private updateAds(dt: number): void {
    let resort = false;
    for (const ad of this.ads) {
      ad.age += dt;
      if (!ad.flat && ad.z < 1) {
        ad.z = Math.min(1, ad.z + dt / ad.approach);
        resort = true;
      }
      if (ad.z >= 1 && ad.xShownAt === null && ad.kind !== 'countdown' && ad.kind !== 'cookie') ad.xShownAt = this.t;
      if (!ad.flat) {
        ad.x = ad.sx + (ad.tx - ad.sx) * easeOut(ad.z);
        ad.y = ad.sy + (ad.ty - ad.sy) * easeOut(ad.z);
      }
      switch (ad.kind) {
        case 'countdown':
          if (ad.z >= 1 && ad.countdown > 0) {
            ad.countdown = Math.max(0, ad.countdown - dt);
            if (ad.countdown === 0) ad.xShownAt = this.t;
          }
          break;
        case 'cookie':
          if (ad.step === 2 && ad.xShownAt === null) ad.xShownAt = this.t;
          break;
        case 'flee':
          if (ad.z >= 1) {
            ad.warpTimer -= dt;
            ad.warpCd -= dt;
            const { left, top, s } = adTopLeft(ad, this.unit);
            const r = fleeCorner(ad, ad.corner);
            const cx = left + (r.x + r.w / 2) * s;
            const cy = top + (r.y + r.h / 2) * s;
            const near = Math.hypot(this.reticle.x - cx, this.reticle.y - cy) < 46 * this.unit;
            if (ad.warpTimer <= 0 || (near && ad.warpCd <= 0)) {
              ad.corner = (ad.corner + 1) % 4;
              ad.warpTimer = this.mod.warpEvery;
              ad.warpCd = this.mod.warpCooldown;
            }
          }
          break;
        case 'track':
          if (ad.z >= 1) {
            const hw = (ad.w * this.unit) / 2;
            const hh = (ad.h * this.unit) / 2;
            const gx = clamp(this.reticle.x, hw, this.W - hw);
            const gy = clamp(this.reticle.y + 70 * this.unit, hh, this.H - hh);
            const dx = gx - ad.tx;
            const dy = gy - ad.ty;
            const d = Math.hypot(dx, dy);
            const sp = this.mod.trackSpeed * this.unit * dt;
            if (d > 1) {
              ad.tx += (dx / d) * Math.min(sp, d);
              ad.ty += (dy / d) * Math.min(sp, d);
            }
          }
          break;
        default:
          break;
      }
    }
    if (resort) this.sortAds();
  }

  private updateOccupancy(dt: number): void {
    const field = this.W * this.H;
    let rate = 0;
    for (const ad of this.ads) {
      if (ad.flat) {
        rate += 1.1;
        continue;
      }
      if (ad.z < 1) continue;
      rate += Math.max(0.45, (adArea(ad, this.unit) / field) * 100 * 0.16);
    }
    if (this.boss && this.phase === 'boss' && this.boss.state !== 'dying') rate += 0.6;
    if (rate === 0) rate = -1.5;
    else rate *= this.mod.occupancyRate;
    this.occupancy = clamp(this.occupancy + rate * dt, 0, 100);
    if (this.occupancy >= 100) this.gameOver();
  }

  private gameOver(): void {
    this.resumePhase = this.phase === 'boss' ? 'boss' : 'waves';
    this.setPhase('over');
    this.sfx('over');
    this.hooks.onGameOver?.(this.stats());
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    if (!b) return;
    b.enter = Math.min(1, b.enter + dt / 1.2);
    b.timer -= dt;
    switch (b.state) {
      case 'enter':
        if (b.timer <= 0) {
          b.state = 'countdown';
          b.timer = this.mod.bossCountdown[b.phase];
        }
        break;
      case 'countdown':
        b.zoom += (1 - b.zoom) * Math.min(1, dt * 4);
        if (b.timer <= 0) {
          b.state = 'open';
          b.openTime = 0;
          b.xShownAt = this.t;
        }
        break;
      case 'open': {
        b.openTime += dt;
        const lunge = b.phase === 2 || this.mod.bossLungeAll;
        const window = lunge ? this.mod.bossLunge : this.mod.bossOpen;
        if (lunge) b.zoom = 1 + Math.min(1, b.openTime / window) * 0.22;
        if (b.openTime >= window) {
          b.state = 'countdown';
          b.timer = this.mod.bossCountdown[b.phase];
          b.spot = this.nextBossSpot(b);
          if (lunge) {
            this.occupancy = clamp(this.occupancy + 10, 0, 100);
            this.float('ボスが迫ってきた！ +10%', this.W / 2, this.H * 0.75, '#ff5c7a', 22);
            this.shake = 0.6;
            this.flash = 0.4;
          } else {
            this.float('×が隠れた', this.W / 2, this.H * 0.75, '#9aa5d6', 18);
          }
        }
        break;
      }
      case 'hit':
        if (b.timer <= 0) {
          b.phase++;
          if (b.phase >= b.phases) {
            b.state = 'dying';
            b.timer = 1.8;
            this.sfx('clear');
          } else {
            b.state = 'countdown';
            b.timer = this.mod.bossCountdown[b.phase];
            b.spot = this.nextBossSpot(b);
            b.zoom = 1;
          }
        }
        break;
      case 'dying':
        if (b.timer <= 0) {
          this.boss = null;
          this.ads = [];
          this.setPhase('clear');
          this.hooks.onClear?.(this.stats());
        } else if (this.rand() < 0.5) {
          const { left, top, s } = bossTopLeft(b, this.unit);
          this.spark(left + this.rand() * b.w * s, top + this.rand() * b.h * s, this.rand() < 0.5 ? '#ffcc00' : '#ff5c7a', 6);
        }
        break;
    }
  }

  /** 次に本物の×を出す場所。NORMAL はフェーズごとに固定、HARD は毎回ランダム（直前と同じ場所は避ける） */
  private nextBossSpot(b: Boss): number {
    if (!this.mod.bossRandomX) return b.phase;
    let spot = Math.floor(this.rand() * BOSS_SPOTS);
    if (spot === b.spot) spot = (spot + 1 + Math.floor(this.rand() * (BOSS_SPOTS - 1))) % BOSS_SPOTS;
    return spot;
  }

  private strike(ad: Ad, at: { x: number; y: number }): void {
    const just = ad.xShownAt !== null && this.t - ad.xShownAt <= this.mod.justWindow;
    const gained = Math.round(strikeScore(this.combo, just) * this.mod.scoreMult);
    this.score += gained;
    this.hits++;
    this.kills++;
    if (just) this.justStrikes++;
    this.bumpCombo();
    this.occupancy = Math.max(0, this.occupancy - 2.5);
    this.ads = this.ads.filter((a) => a !== ad);
    const c = ad.flat ? at : { x: ad.x, y: ad.y };
    this.spark(c.x, c.y, '#4de3ff', 14);
    this.spark(at.x, at.y, '#b6ff5c', 8);
    if (just) this.float('JUST STRIKE!', at.x, at.y - 34 * this.unit, '#ffcc00', 22);
    this.float(`+${gained}`, at.x, at.y - 10 * this.unit, '#ffffff', 18);
    this.sfx(just ? 'just' : 'strike');
  }

  private strikeBoss(px: number, py: number): void {
    const b = this.boss;
    if (!b) return;
    const just = b.xShownAt !== null && this.t - b.xShownAt <= this.mod.justWindow;
    const gained = Math.round((1000 + strikeScore(this.combo, just)) * this.mod.scoreMult);
    this.score += gained;
    this.hits++;
    if (just) this.justStrikes++;
    this.bumpCombo();
    b.state = 'hit';
    b.timer = 0.9;
    b.zoom = 1;
    this.spark(px, py, '#ffcc00', 24);
    this.float(just ? `JUST STRIKE! +${gained}` : `BOSS HIT +${gained}`, px, py - 20, '#ffcc00', 24);
    this.shake = 0.4;
    this.sfx('bossHit');
  }

  private bumpCombo(): void {
    const prev = this.combo;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const bombs = bombsAfterCombo(this.bombs, prev, this.combo, this.mod.bombEvery);
    if (bombs > this.bombs) this.float('ADBLOCKボム +1', this.W - 140 * this.unit, this.H - 120 * this.unit, '#4de3ff', 16);
    this.bombs = bombs;
  }

  private penalty(px: number, py: number, children: number): void {
    this.misclicks++;
    this.score = applyPenalty(this.score, this.mod.penaltyScore);
    this.combo = 0;
    this.occupancy = clamp(this.occupancy + this.mod.penaltyOccupancy, 0, 100);
    this.lock = 0.7;
    this.penaltyWin = 1.0;
    this.flash = 1;
    this.shake = 0.5;
    this.float(`誤クリック！ −${this.mod.penaltyScore}`, px, py - 10, '#ff5c7a', 22);
    this.sfx('penalty');
    const kinds = this.stage.pool.map((r) => r.kind).filter((k) => k !== 'overlay' && k !== 'cookie');
    const choices: AdKind[] = kinds.length ? kinds : ['tiny'];
    for (let i = 0; i < children; i++) {
      if (this.ads.length >= this.stage.maxAds + 4) break;
      this.spawn(choices[Math.floor(this.rand() * choices.length)], { x: px, y: py }, 0.45);
    }
    if (this.occupancy >= 100) this.gameOver();
  }

  // ---------------- effects ----------------

  float(text: string, x: number, y: number, color: string, size: number): void {
    this.floats.push({ text, x, y, color, t: 0, life: 1.1, size });
  }

  spark(x: number, y: number, color: string, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = this.rand() * Math.PI * 2;
      const sp = (60 + this.rand() * 240) * this.unit;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: (3 + this.rand() * 5) * this.unit,
        color,
        t: 0,
        life: 0.4 + this.rand() * 0.4,
      });
    }
  }

  private updateFx(dt: number): void {
    for (const f of this.floats) {
      f.t += dt;
      f.y -= 30 * dt * this.unit;
    }
    this.floats = this.floats.filter((f) => f.t < f.life);
    for (const l of this.lasers) l.t += dt;
    this.lasers = this.lasers.filter((l) => l.t < 0.18);
    for (const p of this.particles) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt * this.unit;
    }
    this.particles = this.particles.filter((p) => p.t < p.life);
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t >= this.banner.life) this.banner = null;
    }
  }

  /** スキャナーで照準に最も近い本物の×（ロックオン表示用） */
  lockTarget(): { x: number; y: number } | null {
    if (!this.scanning) return null;
    let best: { x: number; y: number } | null = null;
    let bestD = 48 * this.unit;
    for (const ad of this.ads) {
      const { left, top, s } = adTopLeft(ad, this.unit);
      for (const part of adParts(ad)) {
        if (part.role !== 'real') continue;
        const x = left + (part.rect.x + part.rect.w / 2) * s;
        const y = top + (part.rect.y + part.rect.h / 2) * s;
        const d = Math.hypot(x - this.reticle.x, y - this.reticle.y);
        if (d < bestD) {
          bestD = d;
          best = { x, y };
        }
      }
    }
    if (this.boss && this.boss.state === 'open') {
      const { left, top, s } = bossTopLeft(this.boss, this.unit);
      const r = bossRealX(this.boss);
      const x = left + (r.x + r.w / 2) * s;
      const y = top + (r.y + r.h / 2) * s;
      if (Math.hypot(x - this.reticle.x, y - this.reticle.y) < bestD) best = { x, y };
    }
    return best;
  }
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}
