import { describe, expect, it } from 'vitest';
import { adParts, adTopLeft, createAd, hitTest, partCenter } from './ads';
import type { Boss } from './ads';
import { STAGES, stageById } from './config';
import { Game } from './engine';
import {
  bombsAfterCombo,
  comboMultiplier,
  isUnlocked,
  nextStage,
  rankFor,
  strikeScore,
} from './rules';
import { emptySave, parseSave, progressCleared, recordClear } from './save';
import type { AdKind } from './types';

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function newGame(stage = 's1' as const, difficulty: 'normal' | 'hard' = 'normal') {
  const g = new Game(stageById(stage), {
    rand: seeded(),
    difficulty,
    known: ['tiny', 'flee', 'fakeClose', 'countdown', 'cookie', 'overlay', 'track'],
  });
  g.resize(1280, 720);
  // イントロを飛ばす
  for (let i = 0; i < 60; i++) g.update(0.05);
  expect(g.phase).toBe('waves');
  g.ads = [];
  return g;
}

function arrive(g: Game, kind: AdKind) {
  const ad = g.spawn(kind);
  ad.z = 1;
  ad.x = ad.tx;
  ad.y = ad.ty;
  return ad;
}

function centerOf(g: Game, kind: AdKind, role: string) {
  const ad = g.ads.find((a) => a.kind === kind)!;
  const part = adParts(ad).find((p) => p.role === role)!;
  return partCenter(ad, part, g.unit);
}

describe('rules', () => {
  it('コンボ倍率は5コンボごとに0.5上がり、×5で頭打ち', () => {
    expect(comboMultiplier(0)).toBe(1);
    expect(comboMultiplier(4)).toBe(1);
    expect(comboMultiplier(5)).toBe(1.5);
    expect(comboMultiplier(1000)).toBe(5);
    expect(strikeScore(0, false)).toBe(100);
    expect(strikeScore(10, true)).toBe(200 + 300);
  });

  it('ランク判定', () => {
    expect(rankFor({ shots: 10, hits: 9, misclicks: 0 })).toBe('S');
    expect(rankFor({ shots: 10, hits: 9, misclicks: 1 })).toBe('A');
    expect(rankFor({ shots: 10, hits: 5, misclicks: 3 })).toBe('B');
    expect(rankFor({ shots: 10, hits: 2, misclicks: 9 })).toBe('C');
    expect(rankFor({ shots: 0, hits: 0, misclicks: 0 })).toBe('C');
  });

  it('ルートの分岐：2-B は STAGE 1 を A 以上で解放', () => {
    expect(isUnlocked('s1', {})).toBe(true);
    expect(isUnlocked('s2a', {})).toBe(false);
    expect(isUnlocked('s2a', { s1: 'C' })).toBe(true);
    expect(isUnlocked('s2b', { s1: 'B' })).toBe(false);
    expect(isUnlocked('s2b', { s1: 'A' })).toBe(true);
    expect(isUnlocked('s3', { s1: 'S', s2b: 'C' })).toBe(true);
    expect(isUnlocked('s4', { s1: 'S', s2a: 'S' })).toBe(false);
    expect(nextStage('s1', { s1: 'B' })).toBe('s2a');
    expect(nextStage('s4', { s4: 'S' })).toBeNull();
  });

  it('20コンボごとにボム補充（上限3）', () => {
    expect(bombsAfterCombo(2, 19, 20)).toBe(3);
    expect(bombsAfterCombo(3, 39, 40)).toBe(3);
    expect(bombsAfterCombo(1, 20, 21)).toBe(1);
  });

  it('全ステージに出現テーブルとボスがある', () => {
    for (const s of STAGES) {
      expect(s.pool.length).toBeGreaterThan(0);
      expect(s.boss.fakeButtons.length).toBe(2);
    }
  });
});

describe('hitTest', () => {
  it('偽の「閉じる」は fake、左上の小さい×が real', () => {
    const ad = createAd({ kind: 'fakeClose', variant: 0, tx: 640, ty: 360, sx: 640, sy: 360, approach: 1, z: 1 });
    const { left, top } = adTopLeft(ad, 1);
    expect(hitTest([ad], left + 12, top + 10, 1, 0)?.part.role).toBe('real');
    expect(hitTest([ad], left + 150, top + ad.h - 30, 1, 0)?.part.role).toBe('fake');
    expect(hitTest([ad], left + 150, top + 80, 1, 0)?.part.role).toBe('body');
    expect(hitTest([ad], left - 50, top - 50, 1, 0)).toBeNull();
  });

  it('手前の広告が先に当たる', () => {
    const back = createAd({ kind: 'tiny', variant: 0, tx: 640, ty: 360, sx: 640, sy: 360, approach: 1, z: 1 });
    const front = createAd({ kind: 'fakeClose', variant: 0, tx: 640, ty: 360, sx: 640, sy: 360, approach: 1, z: 1 });
    expect(hitTest([back, front], 640, 360, 1, 0)?.ad).toBe(front);
  });

  it('カウントダウン中の動画広告は無敵（guard）', () => {
    const ad = createAd({ kind: 'countdown', variant: 0, tx: 640, ty: 360, sx: 640, sy: 360, approach: 1, z: 1 });
    expect(hitTest([ad], 640, 360, 1, 0)?.part.role).toBe('guard');
    ad.countdown = 0;
    expect(hitTest([ad], 640, 360, 1, 0)?.part.role).toBe('body');
  });
});

describe('Game', () => {
  it('本物の×を撃つと撃墜・加点・コンボ', () => {
    const g = newGame();
    arrive(g, 'tiny');
    const p = centerOf(g, 'tiny', 'real');
    g.fire(p.x, p.y);
    expect(g.ads.length).toBe(0);
    expect(g.kills).toBe(1);
    expect(g.combo).toBe(1);
    expect(g.score).toBeGreaterThanOrEqual(100);
  });

  it('偽ボタンを撃つと −500・占有率+15%・広告が3体に分裂・操作不能', () => {
    const g = newGame();
    g.score = 1000;
    g.combo = 7;
    arrive(g, 'fakeClose');
    const p = centerOf(g, 'fakeClose', 'fake');
    g.fire(p.x, p.y);
    expect(g.score).toBe(500);
    expect(g.combo).toBe(0);
    expect(g.misclicks).toBe(1);
    expect(g.occupancy).toBe(15);
    expect(g.ads.length).toBe(4);
    expect(g.controllable).toBe(false);
    g.fire(p.x, p.y);
    expect(g.shots).toBe(1);
  });

  it('クッキーの壁は 設定を管理→すべてオフ→選択を保存 の3手で閉じる', () => {
    const g = newGame();
    arrive(g, 'cookie');
    let p = centerOf(g, 'cookie', 'step');
    g.fire(p.x, p.y);
    p = centerOf(g, 'cookie', 'step');
    g.fire(p.x, p.y);
    expect(g.ads[0].step).toBe(2);
    p = centerOf(g, 'cookie', 'real');
    g.fire(p.x, p.y);
    expect(g.ads.length).toBe(0);
    expect(g.misclicks).toBe(0);
  });

  it('透明オーバーレイがある間は、何を撃っても誘導される', () => {
    const g = newGame();
    arrive(g, 'tiny');
    g.spawn('overlay');
    const p = centerOf(g, 'tiny', 'real');
    g.fire(p.x, p.y);
    expect(g.misclicks).toBe(1);
  });

  it('×が出た直後に撃つと JUST STRIKE', () => {
    const g = newGame();
    const ad = arrive(g, 'countdown');
    ad.countdown = 0.01;
    g.update(0.02);
    const p = centerOf(g, 'countdown', 'real');
    g.fire(p.x, p.y);
    expect(g.justStrikes).toBe(1);
    expect(g.score).toBe(400);
  });

  it('ボムで画面の広告を一掃', () => {
    const g = newGame();
    arrive(g, 'tiny');
    arrive(g, 'flee');
    g.bomb();
    expect(g.ads.length).toBe(0);
    expect(g.bombs).toBe(1);
  });

  it('占有率100%でゲームオーバー、コンティニューで再開', () => {
    let over = 0;
    const g = newGame();
    g.hooks = { onGameOver: () => over++ };
    g.occupancy = 99.9;
    arrive(g, 'fakeClose');
    for (let i = 0; i < 20 && g.phase !== 'over'; i++) g.update(0.05);
    expect(g.phase).toBe('over');
    expect(over).toBe(1);
    expect(g.continueGame()).toBe(true);
    expect(g.phase).toBe('waves');
    expect(g.occupancy).toBe(50);
  });

  it('時間経過でボス戦になり、3回本物の×を撃つとクリア', () => {
    let cleared = 0;
    const g = newGame();
    g.hooks = { onClear: () => cleared++ };
    g.phaseTime = g.stage.duration;
    g.update(0.01);
    expect(g.phase).toBe('boss');
    for (let phase = 0; phase < 3; phase++) {
      g.ads = [];
      const b = g.boss!;
      while (b.state !== 'open') {
        g.update(0.05);
        g.ads = [];
      }
      // 本物の×は bossRealX の中心
      const s = (g.unit * (0.4 + 0.6)) * b.zoom;
      const left = b.x - (b.w * s) / 2;
      const top = b.y - (b.h * s) / 2;
      const spots = [
        [b.w - 27, 27],
        [31, b.h - 31],
        [b.w - 27, b.h - 31],
      ];
      g.fire(left + spots[phase][0] * s, top + spots[phase][1] * s);
      expect(g.boss!.state).toBe('hit');
    }
    for (let i = 0; i < 100 && g.phase !== 'clear'; i++) {
      g.update(0.05);
      g.ads = [];
    }
    expect(g.phase).toBe('clear');
    expect(cleared).toBe(1);
  });

  it('初めて見た敵は discovered に入る', () => {
    const g = new Game(stageById('s1'), { rand: seeded(), known: [] });
    g.resize(1280, 720);
    g.spawn('tiny');
    expect(g.discovered).toContain('tiny');
    expect(g.banner?.title).toContain('極小バッテン');
  });

  it('縦長画面でも広告は画面内に収まる', () => {
    const g = new Game(stageById('s4'), { rand: seeded(3), known: [] });
    g.resize(390, 844);
    for (const k of ['tiny', 'flee', 'fakeClose', 'countdown', 'cookie', 'track'] as AdKind[]) {
      const ad = g.spawn(k);
      const hw = (ad.w * g.unit) / 2;
      expect(ad.tx - hw).toBeGreaterThanOrEqual(0);
      expect(ad.tx + hw).toBeLessThanOrEqual(390);
    }
  });
});

describe('HARD', () => {
  it('NORMAL には偽の×が無く、HARD の広告には偽の×が混ざる', () => {
    const n = newGame('s1', 'normal');
    expect(adParts(arrive(n, 'fakeClose')).some((p) => p.decoy)).toBe(false);
    const h = newGame('s1', 'hard');
    for (const k of ['tiny', 'fakeClose', 'track'] as AdKind[]) {
      const decoy = adParts(arrive(h, k)).find((p) => p.decoy);
      expect(decoy?.role).toBe('fake');
    }
  });

  it('偽の×を撃つと −1000・占有率+20%・子広告4体', () => {
    const g = newGame('s1', 'hard');
    g.score = 3000;
    const ad = arrive(g, 'fakeClose');
    const decoy = adParts(ad).find((p) => p.decoy)!;
    const p = partCenter(ad, decoy, g.unit);
    g.fire(p.x, p.y);
    expect(g.misclicks).toBe(1);
    expect(g.score).toBe(2000);
    expect(g.occupancy).toBe(20);
    expect(g.ads.length).toBe(5);
  });

  it('本物の×を撃つとスコア1.5倍、ボム1個・コンティニュー1回から', () => {
    const g = newGame('s1', 'hard');
    expect(g.bombs).toBe(1);
    expect(g.continues).toBe(1);
    arrive(g, 'tiny');
    const p = centerOf(g, 'tiny', 'real');
    g.fire(p.x, p.y);
    expect(g.score).toBe(150);
  });

  it('ボスの本物の×は NORMAL ではフェーズごとに固定、HARD では毎回ランダム（直前と別の場所）', () => {
    // ×を撃たずに放置すると、×が隠れてカウントダウンからやり直す。そのたびに場所を記録する
    const spots = (difficulty: 'normal' | 'hard') => {
      const g = newGame('s1', difficulty);
      g.phaseTime = g.stage.duration;
      g.update(0.01);
      const seen: number[] = [];
      let prev = '';
      for (let i = 0; i < 6000 && seen.length < 12; i++) {
        const b = g.boss as Boss;
        if (b.state === 'countdown' && prev !== 'countdown') seen.push(b.spot);
        prev = b.state;
        g.occupancy = 0;
        g.ads = [];
        g.update(0.05);
      }
      return seen;
    };
    expect(spots('normal').every((s) => s === 0)).toBe(true);
    const hard = spots('hard');
    expect(hard.length).toBeGreaterThan(5);
    expect(new Set(hard).size).toBeGreaterThan(1);
    for (let i = 1; i < hard.length; i++) expect(hard[i]).not.toBe(hard[i - 1]);
  });
});

describe('save', () => {
  it('壊れたデータは初期値に戻す', () => {
    expect(parseSave('{oops')).toEqual(emptySave());
    expect(parseSave(JSON.stringify({ v: 2 }))).toEqual(emptySave());
  });

  it('HARD の記録は NORMAL と分かれ、ルート解放には両方の良い方を使う', () => {
    const d = recordClear(emptySave(), 's1', 'S', 9000, [], 'hard');
    expect(d.cleared.s1).toBeUndefined();
    expect(d.hard.cleared.s1).toBe('S');
    expect(d.hard.best.s1).toBe(9000);
    const p = progressCleared(recordClear(d, 's1', 'C', 100, []));
    expect(p.s1).toBe('S');
    expect(isUnlocked('s2b', p)).toBe(true);
  });

  it('HARD 導入前のセーブデータも読める', () => {
    const old = JSON.stringify({ v: 1, cleared: { s1: 'A' }, best: { s1: 5000 }, dex: ['tiny'], settings: {} });
    const d = parseSave(old);
    expect(d.cleared.s1).toBe('A');
    expect(d.hard).toEqual({ cleared: {}, best: {} });
    expect(d.difficulty).toBe('normal');
  });

  it('クリア記録は良い方のランク・高い方のスコアを残す', () => {
    let d = recordClear(emptySave(), 's1', 'A', 5000, ['tiny']);
    d = recordClear(d, 's1', 'B', 3000, ['tiny', 'boss-interstitial']);
    expect(d.cleared.s1).toBe('A');
    expect(d.best.s1).toBe(5000);
    expect(d.dex).toEqual(['tiny', 'boss-interstitial']);
  });
});
