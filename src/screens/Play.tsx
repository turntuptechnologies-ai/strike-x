import { useEffect, useRef, useState } from 'react';
import type { Go } from '../App';
import { play as playSfx } from '../game/audio';
import { stageById } from '../game/config';
import { adParts, bossRealX, bossTopLeft, partCenter } from '../game/ads';
import { Game } from '../game/engine';
import { render } from '../game/render';
import type { SaveData } from '../game/save';
import type { Difficulty, RunStats, Settings, StageId } from '../game/types';
import { clipboardText, gameOverText, xIntentUrl } from '../game/share';
import { CopyButton, LogoMark, XPostLink } from './parts';

interface Props {
  stageId: StageId;
  difficulty: Difficulty;
  save: SaveData;
  go: Go;
  retry: () => void;
  onClear: (stats: RunStats) => void;
  onDiscover: (found: string[]) => void;
  onSettings: (s: Settings) => void;
}

const isTouchDevice = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && window.matchMedia('(hover: none)').matches));

export function Play({ stageId, difficulty, save, go, retry, onClear, onDiscover, onSettings }: Props) {
  const stage = stageById(stageId);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [over, setOver] = useState<RunStats | null>(null);
  const [copied, setCopied] = useState('');
  const [bombs, setBombs] = useState(2);
  const [touch, setTouch] = useState(isTouchDevice);
  const settingsRef = useRef(save.settings);
  const cbRef = useRef({ onClear, onDiscover });
  useEffect(() => {
    settingsRef.current = save.settings;
    cbRef.current = { onClear, onDiscover };
  });

  const [game] = useState(
    () =>
      new Game(stage, {
      difficulty,
      touch,
      known: save.dex,
      hooks: {
        sfx: playSfx,
        onClear: (stats) => {
          window.setTimeout(() => cbRef.current.onClear(stats), 1400);
        },
        onGameOver: (stats) => {
          cbRef.current.onDiscover(stats.discovered);
          setOver(stats);
        },
      },
    }),
  );
  const gameRef = useRef(game);
  useEffect(() => {
    // 動作確認用：?debug のときだけゲーム状態を公開する
    if (new URLSearchParams(window.location.search).has('debug')) {
      (window as unknown as Record<string, unknown>).__strikeX = { game, adParts, partCenter, bossRealX, bossTopLeft };
    }
  }, [game]);
  const keys = useRef(new Set<string>());

  const setPause = (p: boolean) => {
    const g = gameRef.current;
    if (p && (g.phase === 'clear' || g.phase === 'over')) return;
    pausedRef.current = p;
    setPaused(p);
    g.setScan(false);
    g.scanning = false;
  };

  // ループ・リサイズ
  useEffect(() => {
    const canvas = canvasRef.current;
    const g = gameRef.current;
    if (!canvas) return;
    // キーボードでの照準移動
    const keyAim = (dt: number) => {
      const k = keys.current;
      let dx = 0;
      let dy = 0;
      if (k.has('ArrowLeft') || k.has('KeyA')) dx -= 1;
      if (k.has('ArrowRight') || k.has('KeyD')) dx += 1;
      if (k.has('ArrowUp') || k.has('KeyW')) dy -= 1;
      if (k.has('ArrowDown') || k.has('KeyS')) dy += 1;
      if (!dx && !dy) return;
      if (settingsRef.current.invertY) dy = -dy;
      const speed = (240 + settingsRef.current.sensitivity * 70) * Math.max(0.6, g.unit);
      g.aim(g.reticle.x + dx * speed * dt, g.reticle.y + dy * speed * dt);
    };
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      g.resize(w, h);
    };
    resize();
    window.addEventListener('resize', resize);
    let raf = 0;
    let last = performance.now();
    let lastBombs = -1;
    const frame = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (!pausedRef.current) {
        keyAim(dt);
        g.update(dt);
      }
      render(ctx, g, { reduceFlash: settingsRef.current.reduceFlash, dpr });
      if (g.bombs !== lastBombs) {
        lastBombs = g.bombs;
        setBombs(g.bombs);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // キーボード
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (!g) return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setPause(!pausedRef.current);
        return;
      }
      if (pausedRef.current) return;
      if (['Space', 'Enter', 'KeyJ'].includes(e.code)) {
        e.preventDefault();
        if (!e.repeat) g.fire();
        return;
      }
      if (e.code === 'KeyB' || e.code === 'KeyX') {
        if (!e.repeat) g.bomb();
        return;
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') g.setScan(true);
      if (e.code.startsWith('Arrow')) e.preventDefault();
      keys.current.add(e.code);
    };
    const up = (e: KeyboardEvent) => {
      keys.current.delete(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') gameRef.current?.setScan(false);
    };
    const blur = () => {
      keys.current.clear();
      setPause(true);
    };
    const vis = () => {
      if (document.hidden) blur();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  // ポインター（マウス・タッチ）
  const touchState = useRef<{ id: number; x0: number; y0: number; t0: number; mode: 'tap' | 'drag' | 'scan'; timer: number } | null>(null);

  const pos = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const g = gameRef.current;
    if (!g || pausedRef.current) return;
    const p = pos(e);
    if (e.pointerType === 'mouse') {
      g.aim(p.x, p.y);
      if (e.button === 0) g.fire();
      if (e.button === 2) g.setScan(true);
      return;
    }
    if (!g.touch) {
      g.touch = true;
      setTouch(true);
    }
    (e.target as Element).setPointerCapture?.(e.pointerId);
    if (touchState.current) return;
    g.aim(p.x, p.y);
    const timer = window.setTimeout(() => {
      if (touchState.current && touchState.current.mode === 'tap') {
        touchState.current.mode = 'scan';
        g.setScan(true);
      }
    }, 280);
    touchState.current = { id: e.pointerId, x0: p.x, y0: p.y, t0: performance.now(), mode: 'tap', timer };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const g = gameRef.current;
    if (!g || pausedRef.current) return;
    const p = pos(e);
    if (e.pointerType === 'mouse') {
      g.aim(p.x, p.y);
      return;
    }
    const ts = touchState.current;
    if (!ts || ts.id !== e.pointerId) return;
    if (ts.mode === 'tap' && Math.hypot(p.x - ts.x0, p.y - ts.y0) > 14) {
      ts.mode = 'drag';
      window.clearTimeout(ts.timer);
    }
    g.aim(p.x, p.y);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const g = gameRef.current;
    if (!g) return;
    if (e.pointerType === 'mouse') {
      if (e.button === 2) g.setScan(false);
      return;
    }
    const ts = touchState.current;
    if (!ts || ts.id !== e.pointerId) return;
    window.clearTimeout(ts.timer);
    touchState.current = null;
    if (pausedRef.current) return;
    if (ts.mode === 'tap') g.fire(ts.x0, ts.y0);
    else if (ts.mode === 'scan') {
      g.setScan(false);
      g.fire();
    }
  };

  const onPointerCancel = () => {
    const ts = touchState.current;
    if (ts) window.clearTimeout(ts.timer);
    touchState.current = null;
    gameRef.current?.setScan(false);
  };

  const overText = (st: RunStats) =>
    gameOverText({
      stageNo: stage.no,
      stageName: stage.name,
      kills: st.kills,
      misclicks: st.misclicks,
      score: st.score,
      hard: difficulty === 'hard',
    });

  const continueGame = () => {
    if (game.continueGame()) setOver(null);
  };

  const s = save.settings;

  return (
    <div className="play">
      <canvas
        ref={canvasRef}
        className="play-canvas"
        aria-label={`STAGE ${stage.no} ${stage.name} のプレイ画面`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onContextMenu={(e) => e.preventDefault()}
      />
      <button type="button" className={`play-pause ${touch ? 'is-touch' : ''}`} aria-label="ポーズ" onClick={() => setPause(true)}>
        II
      </button>
      {touch && (
        <button
          type="button"
          className="play-bomb"
          aria-label={`ADBLOCKボム（のこり${bombs}）`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => gameRef.current?.bomb()}
          disabled={bombs <= 0}
        >
          <span aria-hidden="true">×</span>
          {bombs}
        </button>
      )}

      {paused && (
        <div className="overlay dim" role="dialog" aria-modal="true" aria-labelledby="pause-title">
          <div className="pause-panel">
            <LogoMark small />
            <h2 id="pause-title" className="pix pause-title">
              PAUSE
            </h2>
            <p className="muted center small">ここは広告のない、唯一の安全地帯です</p>
            <button type="button" className="btn primary" autoFocus onClick={() => setPause(false)}>
              <span aria-hidden="true">▶</span>再開する
            </button>
            <div className="field">
              <label htmlFor="sens" className="field-row">
                <span>照準の感度（キー操作）</span>
                <span className="accent">{s.sensitivity}</span>
              </label>
              <input
                id="sens"
                type="range"
                min={1}
                max={10}
                value={s.sensitivity}
                onChange={(e) => onSettings({ ...s, sensitivity: Number(e.target.value) })}
              />
            </div>
            <label className="check">
              <input type="checkbox" checked={s.invertY} onChange={(e) => onSettings({ ...s, invertY: e.target.checked })} />
              照準の上下を反転（キー操作）
            </label>
            <label className="check">
              <input type="checkbox" checked={s.reduceFlash} onChange={(e) => onSettings({ ...s, reduceFlash: e.target.checked })} />
              点滅・揺れのエフェクトを弱める
            </label>
            <label className="check">
              <input type="checkbox" checked={s.mute} onChange={(e) => onSettings({ ...s, mute: e.target.checked })} />
              効果音を消す
            </label>
            <button type="button" className="btn" onClick={retry}>
              リトライ
            </button>
            <button type="button" className="btn" onClick={() => go({ name: 'stages', focus: stageId })}>
              ステージを出る
            </button>
          </div>
          <p className="pause-foot muted small">[Esc] 再開</p>
        </div>
      )}

      {over && (
        <div className="overlay gameover" role="dialog" aria-modal="true" aria-labelledby="over-title">
          <AdWall />
          <div className="gameover-panel">
            <h2 id="over-title" className="pix gameover-title">
              GAME OVER
            </h2>
            <p className="gameover-sub">画面が広告で埋め尽くされました</p>
            <div className="gameover-stats">
              <span>
                STAGE {stage.no}
                {difficulty === 'hard' && ' HARD'}
              </span>
              <span>撃墜 {over.kills}</span>
              <span>誤クリック {over.misclicks}</span>
            </div>
            <div className="stack">
              {game.continues > 0 && (
                <button type="button" className="btn primary center-text" autoFocus onClick={continueGame}>
                  コンティニュー（のこり {game.continues}）
                </button>
              )}
              <button type="button" className="btn center-text" onClick={retry}>
                最初からやり直す
              </button>
              <button type="button" className="btn center-text" onClick={() => go({ name: 'title' })}>
                タイトルへ戻る
              </button>
              <div className="row-gap">
                <XPostLink href={xIntentUrl(overText(over))} />
                <CopyButton text={clipboardText(overText(over))} onDone={setCopied} />
              </div>
              {copied && (
                <p className="small muted" role="status">
                  {copied}
                </p>
              )}
            </div>
            <p className="muted small">※ このゲームは広告を見なくてもコンティニューできます</p>
          </div>
        </div>
      )}
    </div>
  );
}

const WALL = [
  { bg: '#fff8d6', fg: '#c2185b', text: '今だけ90%OFF' },
  { bg: '#ffffff', fg: '#d32f2f', text: '警告！ウイルス検出' },
  { bg: '#222244', fg: '#ffffff', text: '5秒後にスキップ' },
  { bg: '#ffffff', fg: '#2e7d32', text: '［ 閉じる ］' },
  { bg: '#ffe0ec', fg: '#6b2bd9', text: '100万人目の訪問者' },
  { bg: '#e8f0ff', fg: '#1a1a2e', text: 'Cookieに同意する' },
];

function AdWall() {
  return (
    <div className="adwall" aria-hidden="true">
      {Array.from({ length: 49 }, (_, i) => {
        const t = WALL[(i * 5 + Math.floor(i / 7)) % WALL.length];
        return (
          <div key={i} className="adwall-tile" style={{ background: t.bg, color: t.fg }}>
            {t.text}
            <span className="adwall-x">×</span>
          </div>
        );
      })}
    </div>
  );
}
