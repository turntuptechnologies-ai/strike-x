import { useEffect, useRef, useState } from 'react';
import type { Go } from '../App';
import { play as sfx } from '../game/audio';
import { type SaveData, hiScore } from '../game/save';
import type { StageId } from '../game/types';
import { Backdrop } from './parts';

interface Props {
  save: SaveData;
  go: Go;
  play: (s: StageId) => void;
}

type Seq = 'idle' | 'lock' | 'hit' | 'closed';

interface TitleAd {
  id: number;
  x: number;
  y: number;
  rot: number;
}

export function Title({ save, go, play }: Props) {
  const [seq, setSeq] = useState<Seq>('idle');
  const [ads, setAds] = useState<TitleAd[]>([{ id: 0, x: 0, y: 0, rot: 3 }]);
  const [toast, setToast] = useState('');
  const nextId = useRef(1);
  const timers = useRef<number[]>([]);
  const firstTime = save.cleared.s1 === undefined;

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const start = () => {
    if (seq !== 'idle') return;
    setSeq('lock');
    sfx('shoot');
    later(() => {
      setSeq('hit');
      sfx('strike');
    }, 260);
    later(() => setSeq('closed'), 620);
    later(() => (firstTime ? play('s1') : go({ name: 'stages' })), 1100);
  };

  const trap = () => {
    sfx('penalty');
    setToast('それは広告のボタンです。タイトル画面なので許します');
    later(() => setToast(''), 2400);
    setAds((a) =>
      a.length >= 4
        ? a
        : [...a, { id: nextId.current++, x: -40 - Math.random() * 260, y: -60 - Math.random() * 220, rot: (Math.random() - 0.5) * 16 }],
    );
  };

  const closeAd = (id: number) => {
    sfx('strike');
    setAds((a) => a.filter((x) => x.id !== id));
  };

  return (
    <main className={`title seq-${seq}`}>
      <Backdrop />
      <div className="title-inner">
        <p className="title-genre">広告迎撃シューティング</p>
        <div className="title-logo">
          <span className="title-strike pix">STRIKE</span>
          <button type="button" className="title-x" aria-label="ロゴの X を撃ってゲームスタート" onClick={start}>
            <span className="title-lock">LOCK ▼</span>
            <span className="pix title-x-glyph">X</span>
            <span className="title-ring" aria-hidden="true" />
          </button>
        </div>
        <p className="title-sub">押させたいあなた vs 閉じたい私</p>
        <p className="title-hint">▲ ロゴの X を撃ってスタート</p>

        <nav aria-label="メインメニュー" className="title-menu">
          <button type="button" className="btn primary" onClick={start}>
            <span aria-hidden="true">▶</span>ゲームスタート
          </button>
          <button type="button" className="btn" onClick={() => go({ name: 'stages' })}>
            ステージ選択
          </button>
          <button type="button" className="btn" onClick={() => go({ name: 'dex' })}>
            敵図鑑
          </button>
          <button type="button" className="btn" onClick={() => go({ name: 'ranking' })}>
            ランキング
          </button>
          <button type="button" className="btn" onClick={() => go({ name: 'howto' })}>
            遊び方
          </button>
        </nav>
      </div>

      {/* タイトル画面そのものが広告に襲われている */}
      <div className="title-ads">
        {ads.map((a) => (
          <div key={a.id} className="title-ad" style={{ transform: `translate(${a.x}px, ${a.y}px) rotate(${a.rot}deg)` }}>
            <button type="button" className="title-ad-x" aria-label="広告を閉じる" onClick={() => closeAd(a.id)}>
              ×
            </button>
            <div className="title-ad-pr">PR</div>
            <div className="title-ad-head">おめでとうございます！</div>
            <div className="title-ad-body">あなたは本日100万人目の訪問者です</div>
            <button type="button" className="title-ad-cta" onClick={trap}>
              賞品を受け取る
            </button>
          </div>
        ))}
      </div>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      <footer className="title-foot">
        <span className="only-fine">マウスで照準 / クリックで射撃 / [Shift] スキャン / [B] ADBLOCKボム</span>
        <span className="only-coarse">タップで射撃 / 長押しで拡大レンズ / 右下のボタンでADBLOCKボム</span>
        <span className="pix">HI-SCORE {String(hiScore(save)).padStart(7, '0')}</span>
      </footer>
    </main>
  );
}
