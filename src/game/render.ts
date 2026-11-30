import {
  type Ad,
  type Boss,
  FAKE_TEXTS,
  FLEE_TEXTS,
  TINY_TEXTS,
  TRACK_TEXTS,
  VIDEO_TEXTS,
  adParts,
  adTopLeft,
  bossParts,
  bossRealX,
  bossTopLeft,
  decoyRect,
} from './ads';
import { type Game, SCAN_MAX } from './engine';
import { comboMultiplier } from './rules';

export const C = {
  space: '#05061a',
  panel: '#140c38',
  deep: '#0a0826',
  line: '#3f4a8a',
  text: '#e8ecff',
  sub: '#9aa5d6',
  real: '#4de3ff',
  fake: '#ff8a3d',
  damage: '#ff5c7a',
  score: '#ffcc00',
  laser: '#b6ff5c',
};

const DOT = '"DotGothic16", sans-serif';
const PIX = '"Press Start 2P", monospace';
const AD_FONT = 'system-ui, "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif';

export interface RenderOpts {
  reduceFlash: boolean;
  dpr: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  c: string;
}
let stars: Star[] = [];
let starKey = '';

function ensureStars(W: number, H: number): void {
  const key = `${Math.round(W)}x${Math.round(H)}`;
  if (key === starKey) return;
  starKey = key;
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  stars = Array.from({ length: Math.round((W * H) / 5000) }, () => ({
    x: rnd() * W,
    y: rnd() * H * 0.6,
    r: rnd() < 0.2 ? 1.6 : 1,
    c: rnd() < 0.2 ? '#9ff0ff' : rnd() < 0.5 ? '#c9d3ff' : '#ffffff',
  }));
}

function font(px: number, family = DOT): string {
  return `${px}px ${family}`;
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number): number {
  let line = '';
  let yy = y;
  for (const para of text.split('\n')) {
    line = '';
    for (const ch of para) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy);
        line = ch;
        yy += lineH;
      } else line = test;
    }
    ctx.fillText(line, x, yy);
    yy += lineH;
  }
  return yy;
}

function glyphX(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string, width = 1.4): void {
  const h = size / 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - h, cy - h);
  ctx.lineTo(cx + h, cy + h);
  ctx.moveTo(cx + h, cy - h);
  ctx.lineTo(cx - h, cy + h);
  ctx.stroke();
  ctx.restore();
}

// ---------------- background ----------------

function drawBackground(ctx: CanvasRenderingContext2D, g: Game): void {
  const { W, H } = g;
  const hy = g.horizonY;
  const [sky1, sky2] = g.stage.sky;
  const grad = ctx.createRadialGradient(W / 2, hy, 0, W / 2, hy, Math.max(W, H) * 0.75);
  grad.addColorStop(0, sky1);
  grad.addColorStop(0.45, sky2);
  grad.addColorStop(1, C.space);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ensureStars(W, H);
  ctx.globalAlpha = 0.75;
  for (const s of stars) {
    if (s.y > hy) continue;
    ctx.fillStyle = s.c;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  // 床
  ctx.fillStyle = C.deep;
  ctx.fillRect(0, hy, W, H - hy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, hy, W, H - hy);
  ctx.clip();
  ctx.strokeStyle = `${g.stage.grid}66`;
  ctx.lineWidth = 2;
  const depth = H - hy;
  const scroll = (g.t * 0.9) % 1;
  for (let i = 0; i < 14; i++) {
    const k = (i + scroll) / 14;
    const y = hy + depth * k * k;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  const vx = W / 2;
  for (let i = -16; i <= 16; i++) {
    ctx.beginPath();
    ctx.moveTo(vx + i * 12 * g.unit, hy);
    ctx.lineTo(vx + i * 160 * g.unit, H + 40);
    ctx.stroke();
  }
  ctx.restore();

  // 地平線
  ctx.save();
  ctx.shadowColor = '#ff8a3d';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ff8a3d';
  ctx.fillRect(0, hy - 1.5, W, 3);
  ctx.restore();
}

// ---------------- ads ----------------

function drawAd(ctx: CanvasRenderingContext2D, g: Game, ad: Ad): void {
  if (ad.flat) {
    drawOverlay(ctx, g, ad);
    return;
  }
  const { left, top, s } = adTopLeft(ad, g.unit);
  ctx.save();
  ctx.translate(left + (ad.w * s) / 2, top + (ad.h * s) / 2);
  if (ad.rot) ctx.rotate(ad.rot);
  ctx.translate((-ad.w * s) / 2, (-ad.h * s) / 2);
  ctx.scale(s, s);
  ctx.globalAlpha = Math.min(1, 0.35 + ad.z);
  ctx.shadowColor = '#000000aa';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  switch (ad.kind) {
    case 'tiny':
      drawTiny(ctx, ad);
      break;
    case 'flee':
      drawFlee(ctx, ad);
      break;
    case 'fakeClose':
      drawFakeClose(ctx, ad);
      break;
    case 'countdown':
      drawCountdown(ctx, ad);
      break;
    case 'cookie':
      drawCookie(ctx, ad);
      break;
    case 'track':
      drawTrack(ctx, ad);
      break;
    default:
      break;
  }
  const d = decoyRect(ad);
  if (d) drawDecoy(ctx, d);
  ctx.restore();
}

/** 広告画像に描かれた偽の×：本物より大きく、丸い背景で「いかにも閉じるボタン」に見せる */
function drawDecoy(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }): void {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  ctx.save();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#000000aa';
  ctx.beginPath();
  ctx.arc(cx, cy, r.w / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffffcc';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  glyphX(ctx, cx, cy, r.w * 0.42, '#ffffff', 2);
}

function noShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

function adLabel(ctx: CanvasRenderingContext2D, x: number, y: number, text = '広告'): void {
  ctx.font = font(9, AD_FONT);
  ctx.fillStyle = '#8a7a3a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(text, x, y);
}

function drawTiny(ctx: CanvasRenderingContext2D, ad: Ad): void {
  ctx.fillStyle = '#fff8d6';
  ctx.fillRect(0, 0, ad.w, ad.h);
  noShadow(ctx);
  ctx.strokeStyle = '#ffcc00';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, ad.w - 2, ad.h - 2);
  adLabel(ctx, 8, 6);
  ctx.font = font(19, AD_FONT);
  ctx.fillStyle = '#c2185b';
  ctx.textBaseline = 'middle';
  ctx.fillText(TINY_TEXTS[ad.variant % TINY_TEXTS.length], 10, ad.h / 2 + 6);
  glyphX(ctx, ad.w - 7, 6, 5, '#d0c8a8', 1);
}

function drawFlee(ctx: CanvasRenderingContext2D, ad: Ad): void {
  ctx.fillStyle = '#ffffff';
  rrect(ctx, 0, 0, ad.w, ad.h, 6);
  ctx.fill();
  noShadow(ctx);
  ctx.fillStyle = '#ffe0ec';
  ctx.fillRect(0, ad.h - 30, ad.w, 30);
  adLabel(ctx, 22, 6, 'PR');
  ctx.font = font(20, AD_FONT);
  ctx.fillStyle = '#6b2bd9';
  ctx.textBaseline = 'top';
  ctx.fillText(FLEE_TEXTS[ad.variant % FLEE_TEXTS.length], 22, 26);
  ctx.font = font(13, AD_FONT);
  ctx.fillStyle = '#444';
  ctx.fillText('タップして受け取る ▶', 22, ad.h - 23);
  const r = adParts(ad)[0].rect;
  const blink = ad.warpCd > 0.35 ? 0.35 : 1;
  ctx.globalAlpha *= blink;
  glyphX(ctx, r.x + r.w / 2, r.y + r.h / 2, 8, '#9a9a9a', 1.4);
}

function drawFakeClose(ctx: CanvasRenderingContext2D, ad: Ad): void {
  const t = FAKE_TEXTS[ad.variant % FAKE_TEXTS.length];
  ctx.fillStyle = '#ffffff';
  rrect(ctx, 0, 0, ad.w, ad.h, 6);
  ctx.fill();
  noShadow(ctx);
  glyphX(ctx, 12, 10, 7, '#c4c4c4', 1.2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = font(22, AD_FONT);
  ctx.fillStyle = '#d32f2f';
  ctx.fillText(t.title, 20, 28);
  ctx.font = font(14, AD_FONT);
  ctx.fillStyle = '#222';
  wrapText(ctx, t.body, 20, 64, ad.w - 40, 20);
  const btnColors = ['#2e7d32', '#ff9800', '#1e88e5'];
  ctx.fillStyle = btnColors[ad.variant % btnColors.length];
  rrect(ctx, 20, ad.h - 50, ad.w - 40, 36, 4);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = font(18, AD_FONT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t.btn, ad.w / 2, ad.h - 32);
}

function drawCountdown(ctx: CanvasRenderingContext2D, ad: Ad): void {
  const t = VIDEO_TEXTS[ad.variant % VIDEO_TEXTS.length];
  const g = ctx.createLinearGradient(0, 0, ad.w, ad.h);
  g.addColorStop(0, '#2b2b6b');
  g.addColorStop(1, '#6b2b4b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ad.w, ad.h);
  noShadow(ctx);
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, ad.w - 2, ad.h - 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = font(26, AD_FONT);
  ctx.fillStyle = '#fff';
  ctx.fillText(t.title, 20, 20);
  ctx.font = font(14, AD_FONT);
  ctx.fillStyle = '#ddd';
  ctx.fillText(t.sub, 20, 58);
  // 再生マーク
  ctx.fillStyle = '#ffffff33';
  ctx.beginPath();
  ctx.moveTo(ad.w / 2 - 18, ad.h / 2 - 22);
  ctx.lineTo(ad.w / 2 + 24, ad.h / 2);
  ctx.lineTo(ad.w / 2 - 18, ad.h / 2 + 22);
  ctx.fill();
  // 進捗バー
  const prog = 1 - ad.countdown / 3.5;
  ctx.fillStyle = '#ffcc00';
  ctx.fillRect(0, ad.h - 4, ad.w * Math.min(1, 0.15 + prog * 0.85), 4);
  ctx.fillStyle = '#000000cc';
  ctx.font = font(13, AD_FONT);
  ctx.textBaseline = 'middle';
  if (ad.countdown > 0) {
    const label = `${Math.ceil(ad.countdown)}秒後にスキップできます`;
    const w = ctx.measureText(label).width + 24;
    ctx.fillRect(ad.w - w, ad.h - 48, w, 32);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, ad.w - w + 12, ad.h - 32);
  } else {
    ctx.fillRect(ad.w - 160, ad.h - 48, 160, 32);
    ctx.fillStyle = '#fff';
    ctx.fillText('詳しくはこちら ▶', ad.w - 148, ad.h - 32);
    ctx.fillStyle = '#00000088';
    ctx.beginPath();
    ctx.arc(ad.w - 19, 17, 11, 0, Math.PI * 2);
    ctx.fill();
    glyphX(ctx, ad.w - 19, 17, 9, '#ffffff', 1.8);
  }
}

function drawCookie(ctx: CanvasRenderingContext2D, ad: Ad): void {
  ctx.fillStyle = '#f4f6fb';
  rrect(ctx, 0, 0, ad.w, ad.h, 8);
  ctx.fill();
  noShadow(ctx);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1a1a2e';
  ctx.font = font(17, AD_FONT);
  ctx.fillText(ad.step === 0 ? 'Cookieの使用について' : 'Cookieの設定', 18, 16);
  ctx.font = font(12, AD_FONT);
  ctx.fillStyle = '#444';
  if (ad.step === 0) {
    wrapText(ctx, '当サイトは体験向上と広告配信のためにCookieを使用します。続行すると同意したものとみなされます。', 18, 42, ad.w - 36, 17);
    ctx.font = font(11, AD_FONT);
    ctx.fillStyle = '#a8adbd';
    ctx.fillText('設定を管理', 20, ad.h - 29);
  } else {
    const labels = ['広告のパーソナライズ', '行動分析', '第三者への提供'];
    labels.forEach((l, i) => {
      const y = 42 + i * 20;
      ctx.fillStyle = '#444';
      ctx.fillText(l, 18, y);
      const on = ad.step === 1;
      ctx.fillStyle = on ? '#2e7d32' : '#c4c8d4';
      rrect(ctx, 170, y - 1, 30, 14, 7);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(on ? 193 : 177, y + 6, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = '#a8adbd';
    ctx.lineWidth = 1;
    ctx.font = font(12, AD_FONT);
    ctx.fillStyle = '#7a7f90';
    ctx.textBaseline = 'middle';
    rrect(ctx, 18, ad.h - 44, 92, 28, 4);
    ctx.stroke();
    ctx.fillText('すべてオフ', 32, ad.h - 30);
    if (ad.step === 2) {
      rrect(ctx, 122, ad.h - 44, 100, 28, 4);
      ctx.stroke();
      ctx.fillText('選択を保存', 136, ad.h - 30);
    }
  }
  ctx.fillStyle = '#1e88e5';
  rrect(ctx, ad.w - 200, ad.h - 52, 180, 38, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = font(16, AD_FONT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ad.step === 0 ? 'すべて同意する' : 'すべて許可', ad.w - 110, ad.h - 33);
}

function drawTrack(ctx: CanvasRenderingContext2D, ad: Ad): void {
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, ad.w, ad.h);
  noShadow(ctx);
  ctx.fillStyle = '#ffcc00';
  ctx.fillRect(0, 0, 6, ad.h);
  ctx.font = font(15, AD_FONT);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(TRACK_TEXTS[ad.variant % TRACK_TEXTS.length], 20, ad.h / 2);
  glyphX(ctx, ad.w - 8, 8, 6, '#6a6a80', 1.2);
}

function drawOverlay(ctx: CanvasRenderingContext2D, g: Game, ad: Ad): void {
  const { W, H } = g;
  ctx.save();
  // ほとんど見えない揺らぎ
  ctx.globalAlpha = 0.05 + 0.03 * Math.sin(g.t * 3);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  const off = (g.t * 40) % 60;
  for (let x = -H; x < W; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x + off, 0);
    ctx.lineTo(x + off + H, H);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (g.scanning) {
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = C.fake;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, W - 12, H - 12);
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff8a3d22';
    ctx.fillRect(6, 6, W - 12, H - 12);
    const r = adParts(ad)[0].rect;
    const s = g.unit;
    glyphX(ctx, (r.x + r.w / 2) * s, (r.y + r.h / 2) * s, 10 * s, '#ffffff', 2);
  }
  ctx.restore();
}

// ---------------- boss ----------------

function drawBoss(ctx: CanvasRenderingContext2D, g: Game, b: Boss): void {
  const { left, top, s } = bossTopLeft(b, g.unit);
  ctx.save();
  ctx.translate(left, top);
  ctx.scale(s, s);
  if (b.state === 'dying') ctx.globalAlpha = Math.max(0, b.timer / 1.8);
  if (b.state === 'hit') ctx.translate(Math.sin(g.t * 80) * 6, 0);
  ctx.shadowColor = '#ff3b6b66';
  ctx.shadowBlur = 80;
  const bg = ctx.createLinearGradient(0, 0, b.w, b.h);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(1, '#f2f4ff');
  ctx.fillStyle = bg;
  rrect(ctx, 0, 0, b.w, b.h, 10);
  ctx.fill();
  noShadow(ctx);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = font(12, AD_FONT);
  ctx.fillStyle = '#888';
  ctx.fillText('広告', 56, 40);
  ctx.font = font(42, AD_FONT);
  ctx.fillStyle = '#3a1d6e';
  wrapText(ctx, b.def.headline, 56, 66, 560, 52);
  ctx.font = font(18, AD_FONT);
  ctx.fillStyle = '#444';
  wrapText(ctx, b.def.body, 56, 190, 560, 28);

  const btnY = b.h - 96;
  ctx.fillStyle = '#e53935';
  rrect(ctx, 56, btnY, 300, 58, 29);
  ctx.fill();
  ctx.strokeStyle = '#3a1d6e';
  ctx.lineWidth = 2;
  rrect(ctx, 372, btnY, 220, 58, 29);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(21, AD_FONT);
  ctx.fillStyle = '#fff';
  ctx.fillText(b.def.fakeButtons[0], 206, btnY + 29);
  ctx.fillStyle = '#3a1d6e';
  ctx.font = font(19, AD_FONT);
  ctx.fillText(b.def.fakeButtons[1], 482, btnY + 29);

  // 画像
  const ix = b.w - 360;
  const ig = ctx.createLinearGradient(ix, 40, ix + 300, 40 + 390);
  ig.addColorStop(0, b.def.accent[0]);
  ig.addColorStop(1, b.def.accent[1]);
  ctx.fillStyle = ig;
  rrect(ctx, ix, 40, 300, 390, 8);
  ctx.fill();
  ctx.fillStyle = '#00000055';
  ctx.beginPath();
  ctx.arc(ix + 23, 67, 15, 0, Math.PI * 2);
  ctx.fill();
  glyphX(ctx, ix + 23, 67, 12, '#ffffff', 2);
  ctx.fillStyle = '#fff';
  ctx.font = font(56, PIX);
  ctx.fillText(`${98 - b.phase * 7}%`, ix + 150, 370);

  // 本物の×の場所
  const r = bossRealX(b);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  if (b.state === 'countdown' || b.state === 'enter') {
    ctx.strokeStyle = '#d0d0d0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#9a9a9a';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, b.timer / g.mod.bossCountdown[b.phase]));
    ctx.stroke();
    ctx.fillStyle = '#777';
    ctx.font = font(14, AD_FONT);
    ctx.fillText(String(Math.max(1, Math.ceil(b.timer))), cx, cy + 1);
  } else if (b.state === 'open') {
    ctx.fillStyle = '#00000022';
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fill();
    glyphX(ctx, cx, cy, 12, '#555555', 2.2);
  }
  ctx.restore();
}

// ---------------- player ----------------

function drawShip(ctx: CanvasRenderingContext2D, g: Game): void {
  const w = (g.portrait ? 120 : 200) * g.unit * (g.portrait ? 1.4 : 1);
  const s = w / 240;
  const tilt = Math.max(-0.25, Math.min(0.25, (g.reticle.x - g.shipX) / (g.W * 0.8)));
  ctx.save();
  ctx.translate(g.shipX, g.shipY);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  ctx.translate(-120, -70);
  const poly = (pts: number[], color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    ctx.fill();
  };
  poly([120, 10, 150, 96, 120, 120, 90, 96], '#c9d3ef');
  poly([120, 10, 150, 96, 120, 84], '#8f9cc8');
  poly([90, 96, 4, 128, 70, 80], '#5865a8');
  poly([150, 96, 236, 128, 170, 80], '#3f4a8a');
  poly([120, 44, 132, 78, 120, 86, 108, 78], '#4de3ff');
  const flame = 1 + Math.sin(g.t * 40) * 0.15;
  ctx.save();
  ctx.translate(120, 112);
  ctx.scale(1, flame);
  poly([-20, 0, 0, 36, 20, 0], '#ff8a3d');
  ctx.restore();
  ctx.restore();
}

function brackets(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, width: number, cross: boolean): void {
  const h = size / 2;
  const k = size * 0.22;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(x - h, y - h + k);
  ctx.lineTo(x - h, y - h);
  ctx.lineTo(x - h + k, y - h);
  ctx.moveTo(x + h - k, y - h);
  ctx.lineTo(x + h, y - h);
  ctx.lineTo(x + h, y - h + k);
  ctx.moveTo(x + h, y + h - k);
  ctx.lineTo(x + h, y + h);
  ctx.lineTo(x + h - k, y + h);
  ctx.moveTo(x - h + k, y + h);
  ctx.lineTo(x - h, y + h);
  ctx.lineTo(x - h, y + h - k);
  if (cross) {
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x, y + 6);
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x + 6, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawReticle(ctx: CanvasRenderingContext2D, g: Game): void {
  const { x, y } = g.reticle;
  const color = g.lock > 0 ? C.damage : C.real;
  const nx = g.shipX + (x - g.shipX) * 0.55;
  const ny = g.shipY - 40 * g.unit + (y - g.shipY + 40 * g.unit) * 0.55;
  brackets(ctx, nx, ny, 64 * g.unit, color, 3, false);
  brackets(ctx, x, y, 36, color, 2, true);
}

function drawLasers(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = C.laser;
  ctx.shadowBlur = 12;
  for (const l of g.lasers) {
    const k = l.t / 0.18;
    const a = Math.max(0, k - 0.35);
    const b = Math.min(1, k + 0.15);
    ctx.strokeStyle = C.laser;
    ctx.lineWidth = 6 * (1 - k) + 2;
    ctx.beginPath();
    ctx.moveTo(l.x0 + (l.x1 - l.x0) * a, l.y0 + (l.y1 - l.y0) * a);
    ctx.lineTo(l.x0 + (l.x1 - l.x0) * b, l.y0 + (l.y1 - l.y0) * b);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, g: Game): void {
  for (const p of g.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

// ---------------- scanner ----------------

function tag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, kind: 'real' | 'fake' | 'guard', size: number, maxX: number): void {
  ctx.font = font(size);
  const w = ctx.measureText(text).width + 12;
  const h = size + 8;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const bx = Math.max(4, Math.min(x, maxX - w - 4));
  y = Math.max(4, y);
  if (kind === 'guard') {
    ctx.strokeStyle = C.fake;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#05061acc';
    ctx.fillRect(bx, y, w, h);
    ctx.strokeRect(bx, y, w, h);
    ctx.fillStyle = C.fake;
  } else {
    ctx.fillStyle = kind === 'real' ? C.real : C.fake;
    ctx.fillRect(bx, y, w, h);
    ctx.fillStyle = kind === 'real' ? C.space : '#1a0b00';
  }
  ctx.fillText(text, bx + 6, y + h / 2 + 1);
  ctx.restore();
}

function drawScan(ctx: CanvasRenderingContext2D, g: Game): void {
  const size = Math.max(11, 13 * g.unit);
  for (const ad of g.ads) {
    const { left, top, s } = adTopLeft(ad, g.unit);
    for (const part of adParts(ad)) {
      if (!part.tag) continue;
      const x = left + part.rect.x * s;
      const y = top + part.rect.y * s;
      if (part.role === 'real' || part.role === 'step') {
        ctx.save();
        ctx.strokeStyle = C.real;
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 3, y - 3, part.rect.w * s + 6, part.rect.h * s + 6);
        ctx.restore();
        tag(ctx, part.tag, x + part.rect.w * s + 6, y - size - 4, 'real', size, g.W);
      } else if (part.role === 'fake') {
        tag(ctx, part.tag, x, y + part.rect.h * s + 4, 'fake', size, g.W);
      } else if (part.role === 'guard') {
        tag(ctx, part.tag, x + 8, y + part.rect.h * s + 6, 'guard', size, g.W);
      }
    }
  }
  if (g.boss && g.boss.state !== 'dying') {
    const { left, top, s } = bossTopLeft(g.boss, g.unit);
    for (const part of bossParts(g.boss)) {
      if (!part.tag) continue;
      const x = left + part.rect.x * s;
      const y = top + part.rect.y * s;
      if (part.role === 'real' || part.role === 'guard') tag(ctx, part.tag, Math.min(x - 120 * s, g.W - 200), y - size - 12, part.role === 'real' ? 'real' : 'guard', size, g.W);
      else if (part.role === 'fake') tag(ctx, part.tag, x, y + part.rect.h * s + 4, 'fake', size, g.W);
    }
  }
  const lock = g.lockTarget();
  if (lock) {
    ctx.save();
    ctx.strokeStyle = C.real;
    ctx.lineWidth = 2;
    ctx.shadowColor = C.real;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(lock.x, lock.y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = font(13);
    ctx.fillStyle = C.real;
    ctx.textAlign = 'center';
    ctx.fillText('LOCK ▼', lock.x, lock.y - 30);
    ctx.restore();
  }
}

function drawLens(ctx: CanvasRenderingContext2D, g: Game): void {
  const r = (g.portrait ? 70 : 80) * Math.max(0.8, g.unit);
  const zoom = 2.2;
  // タッチでは指で隠れないよう照準の上にレンズを出す
  const lx = g.reticle.x;
  const ly = g.touch ? Math.max(r + 8, g.reticle.y - r - 30) : g.reticle.y;
  ctx.save();
  ctx.beginPath();
  ctx.arc(lx, ly, r, 0, Math.PI * 2);
  ctx.clip();
  // 拡大した世界をもう一度描く（ベクターなので拡大しても粗くならない）
  ctx.translate(lx, ly);
  ctx.scale(zoom, zoom);
  ctx.translate(-g.reticle.x, -g.reticle.y);
  drawBackground(ctx, g);
  if (g.boss) drawBoss(ctx, g, g.boss);
  for (const ad of g.ads) drawAd(ctx, g, ad);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = C.real;
  ctx.lineWidth = 3;
  ctx.shadowColor = C.real;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(lx, ly, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(lx - 8, ly);
  ctx.lineTo(lx + 8, ly);
  ctx.moveTo(lx, ly - 8);
  ctx.lineTo(lx, ly + 8);
  ctx.stroke();
  ctx.restore();
}

// ---------------- HUD ----------------

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, value: number, kind: 'occ' | 'boss' | 'scan'): void {
  const danger = kind === 'occ' && value >= 80;
  ctx.fillStyle = '#1c1a44';
  ctx.fillRect(x, y, w, h);
  const fill = w * Math.max(0, Math.min(1, value / 100));
  if (kind === 'occ') {
    if (value < 40) ctx.fillStyle = C.laser;
    else if (danger) ctx.fillStyle = C.damage;
    else {
      const gr = ctx.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, C.score);
      gr.addColorStop(1, C.damage);
      ctx.fillStyle = gr;
    }
  } else ctx.fillStyle = kind === 'boss' ? C.damage : C.real;
  ctx.fillRect(x, y, fill, h);
  ctx.strokeStyle = danger || kind === 'boss' ? C.damage : '#5865a8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawHud(ctx: CanvasRenderingContext2D, g: Game): void {
  const k = g.portrait ? Math.min(1.2, g.W / 390) : Math.max(0.75, g.unit);
  const pad = (g.portrait ? 16 : 32) * k;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = C.sub;
  ctx.font = font(12 * k);
  ctx.fillText('SCORE', pad, 20 * k);
  ctx.fillStyle = '#fff';
  ctx.font = font((g.portrait ? 14 : 20) * k, PIX);
  ctx.fillText(String(g.score).padStart(7, '0'), pad, 38 * k);

  const comboX = g.portrait ? g.W - pad - 60 * k : g.W - pad;
  ctx.textAlign = 'right';
  ctx.fillStyle = C.sub;
  ctx.font = font(12 * k);
  ctx.fillText(g.portrait ? 'COMBO' : 'STRIKE COMBO', comboX, 20 * k);
  ctx.fillStyle = C.score;
  ctx.font = font((g.portrait ? 14 : 20) * k, PIX);
  ctx.fillText(`×${g.combo}`, comboX, 38 * k);
  if (!g.portrait && g.combo >= 5) {
    ctx.font = font(12 * k);
    ctx.fillStyle = C.sub;
    ctx.fillText(`倍率 ×${comboMultiplier(g.combo)}`, comboX, 66 * k);
  }

  if (!g.portrait && !g.boss) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c9d3ff';
    ctx.font = font(15 * k);
    ctx.fillText(`STAGE ${g.stage.no}　${g.stage.name}`, g.W / 2, 22 * k);
  }
  if (g.difficulty === 'hard') {
    ctx.textAlign = g.portrait ? 'left' : 'center';
    ctx.font = font(11 * k, PIX);
    ctx.fillStyle = C.damage;
    if (g.portrait) ctx.fillText('HARD', pad + 64 * k, 20 * k);
    else ctx.fillText('HARD', g.W / 2, g.boss ? 76 * k : 46 * k);
  }

  // ボスのHP
  if (g.boss) {
    const bw = Math.min(720 * k, g.W - pad * 2);
    const bx = (g.W - bw) / 2;
    const by = (g.portrait ? 72 : 52) * k + (g.portrait ? 30 * k : 0);
    ctx.textAlign = 'left';
    ctx.font = font(13 * k);
    ctx.fillStyle = C.damage;
    ctx.fillText(`BOSS ― ${g.boss.def.name}`, bx, by - 18 * k);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#c9d3ff';
    ctx.fillText(`PHASE ${Math.min(g.boss.phase + 1, 3)} / 3`, bx + bw, by - 18 * k);
    const hp = ((g.boss.phases - g.boss.phase) / g.boss.phases) * 100;
    bar(ctx, bx, by, bw, 10 * k, hp, 'boss');
  }

  // 画面占有率
  const ow = g.portrait ? g.W - pad * 2 : 360 * k;
  const oy = g.portrait ? 76 * k : g.H - 58 * k;
  ctx.textAlign = 'left';
  ctx.font = font(14 * k);
  ctx.fillStyle = C.text;
  ctx.fillText('画面占有率', pad, oy - (g.portrait ? 4 : 0) * k);
  ctx.textAlign = 'right';
  ctx.font = font(12 * k, PIX);
  ctx.fillStyle = g.occupancy >= 80 ? C.damage : C.fake;
  ctx.fillText(`${Math.floor(g.occupancy)}%`, pad + ow, oy);
  bar(ctx, pad, oy + 20 * k, ow, (g.portrait ? 8 : 14) * k, g.occupancy, 'occ');
  if (!g.portrait) {
    ctx.textAlign = 'left';
    ctx.font = font(11 * k);
    ctx.fillStyle = C.sub;
    ctx.fillText('100%で画面が広告に埋まりゲームオーバー', pad, oy + 40 * k);
  }

  // スキャナー
  const sw = 140 * k;
  const sx = g.portrait ? pad : g.W / 2 - sw / 2;
  const sy = g.portrait ? g.H - 40 * k : g.H - 40 * k;
  ctx.textAlign = 'left';
  ctx.font = font(11 * k);
  ctx.fillStyle = g.scanning ? C.real : C.sub;
  ctx.fillText(g.touch ? 'SCAN 長押し' : 'SCAN [Shift]/右クリック', sx, sy - 16 * k);
  bar(ctx, sx, sy, sw, 6 * k, (g.scanEnergy / SCAN_MAX) * 100, 'scan');

  // ボム（タッチは DOM のボタンで出す）
  if (!g.touch) {
    ctx.textAlign = 'right';
    ctx.font = font(14 * k);
    ctx.fillStyle = C.text;
    ctx.fillText('ADBLOCKボム', g.W - pad, g.H - 92 * k);
    for (let i = 0; i < 3; i++) {
      const bx = g.W - pad - (i + 1) * 34 * k - i * 8 * k;
      const by = g.H - 70 * k;
      const s = 30 * k;
      ctx.save();
      if (i < g.bombs) {
        ctx.strokeStyle = C.real;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, s, s);
        glyphX(ctx, bx + s / 2, by + s / 2, s * 0.4, C.real, 2);
      } else {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, s, s);
      }
      ctx.restore();
    }
    ctx.textAlign = 'right';
    ctx.font = font(11 * k);
    ctx.fillStyle = C.sub;
    ctx.fillText('[B] 画面内の広告を一掃', g.W - pad, g.H - 30 * k);
  }
}

function drawFloats(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of g.floats) {
    ctx.globalAlpha = 1 - Math.max(0, f.t / f.life - 0.5) * 2;
    ctx.font = font(f.size * Math.max(0.8, g.unit));
    ctx.fillStyle = '#05061a';
    ctx.fillText(f.text, f.x + 2, f.y + 2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawPenaltyWindow(ctx: CanvasRenderingContext2D, g: Game): void {
  if (g.penaltyWin <= 0) return;
  const k = 1 - g.penaltyWin; // 0→1
  const pop = Math.min(1, k * 4);
  const w = Math.min(620 * g.unit * 1.2, g.W - 32);
  const h = w * 0.58;
  ctx.save();
  ctx.globalAlpha = g.penaltyWin > 0.25 ? 1 : g.penaltyWin / 0.25;
  ctx.translate(g.W / 2, g.H * 0.42);
  ctx.rotate(-0.05);
  ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 60;
  ctx.fillStyle = '#ffffff';
  rrect(ctx, 0, 0, w, h, 8);
  ctx.fill();
  noShadow(ctx);
  ctx.strokeStyle = C.damage;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#e6e6ee';
  ctx.fillRect(2, 2, w - 4, 32);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(18 + i * 18, 18, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#fff';
  rrect(ctx, 76, 8, w - 90, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#666';
  ctx.font = font(12, AD_FONT);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('https://super-cleaner-pro.example/install?ref=ad', 86, 18);
  const fs = Math.max(14, w / 22);
  ctx.font = font(fs, AD_FONT);
  ctx.fillStyle = '#d32f2f';
  ctx.textBaseline = 'top';
  ctx.fillText('ダウンロードが開始されます…', 26, 56);
  ctx.font = font(fs * 0.5, AD_FONT);
  ctx.fillStyle = '#222';
  ctx.fillText('ご利用ありがとうございます。続けてこちらのおすすめアプリもどうぞ。', 26, 64 + fs * 1.2);
  const gw = (w - 52 - 24) / 3;
  const grads: [string, string][] = [
    ['#ffcc00', '#ff8a3d'],
    ['#6b2bd9', '#ff3b6b'],
    ['#2e7d32', '#4de3ff'],
  ];
  grads.forEach(([a, b], i) => {
    const x = 26 + i * (gw + 12);
    const gr = ctx.createLinearGradient(x, 0, x + gw, h);
    gr.addColorStop(0, a);
    gr.addColorStop(1, b);
    ctx.fillStyle = gr;
    rrect(ctx, x, h * 0.48, gw, h * 0.42, 6);
    ctx.fill();
  });
  ctx.restore();
}

function drawBanner(ctx: CanvasRenderingContext2D, g: Game): void {
  const b = g.banner;
  if (!b) return;
  const fade = Math.min(1, b.t / 0.2, (b.life - b.t) / 0.3);
  const k = Math.max(0.7, g.portrait ? g.W / 420 : g.unit);
  ctx.save();
  ctx.globalAlpha = Math.max(0, fade);
  const y = g.H * (g.portrait ? 0.3 : 0.34);
  ctx.fillStyle = '#05061acc';
  ctx.fillRect(0, y - 46 * k, g.W, 104 * k);
  ctx.fillStyle = b.color;
  ctx.fillRect(0, y - 46 * k, g.W, 2);
  ctx.fillRect(0, y + 58 * k - 2, g.W, 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const titleFont = /^[\x20-\x7e]+$/.test(b.title) ? PIX : DOT;
  ctx.font = font((titleFont === PIX ? 28 : 32) * k, titleFont);
  ctx.fillStyle = '#fff';
  ctx.fillText(b.title, g.W / 2, y - 6 * k);
  ctx.font = font(17 * k);
  ctx.fillStyle = b.color;
  wrapCenter(ctx, b.sub, g.W / 2, y + 32 * k, g.W - 32);
  ctx.restore();
}

function wrapCenter(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number): void {
  if (ctx.measureText(text).width <= maxW) {
    ctx.fillText(text, x, y);
    return;
  }
  const size = parseFloat(ctx.font);
  ctx.font = font(size * (maxW / ctx.measureText(text).width));
  ctx.fillText(text, x, y);
}

export function render(ctx: CanvasRenderingContext2D, g: Game, o: RenderOpts): void {
  ctx.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
  ctx.save();
  if (g.shake > 0 && !o.reduceFlash) {
    const m = g.shake * 10 * g.unit;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawBackground(ctx, g);
  if (g.boss) drawBoss(ctx, g, g.boss);
  for (const ad of g.ads) drawAd(ctx, g, ad);
  drawLasers(ctx, g);
  drawParticles(ctx, g);
  drawShip(ctx, g);
  if (g.scanning) drawScan(ctx, g);
  ctx.restore();
  if (g.scanning) drawLens(ctx, g);
  drawReticle(ctx, g);
  drawFloats(ctx, g);
  drawPenaltyWindow(ctx, g);
  if (g.bombFx > 0) {
    ctx.save();
    ctx.globalAlpha = o.reduceFlash ? g.bombFx * 0.2 : g.bombFx * 0.5;
    const r = (1 - g.bombFx) * Math.max(g.W, g.H) * 1.2;
    ctx.strokeStyle = C.real;
    ctx.lineWidth = 30 * g.unit;
    ctx.beginPath();
    ctx.arc(g.shipX, g.shipY, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (g.flash > 0) {
    ctx.fillStyle = `rgba(255, 92, 122, ${(o.reduceFlash ? 0.08 : 0.3) * g.flash})`;
    ctx.fillRect(0, 0, g.W, g.H);
  }
  if (g.occupancy >= 80 && g.phase !== 'over') {
    ctx.save();
    ctx.strokeStyle = C.damage;
    ctx.globalAlpha = o.reduceFlash ? 0.5 : 0.4 + 0.4 * Math.sin(g.t * 8);
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, g.W - 6, g.H - 6);
    ctx.restore();
  }
  drawHud(ctx, g);
  drawBanner(ctx, g);
}
