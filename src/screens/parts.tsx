import type { ReactNode } from 'react';
import type { Go } from '../App';

export function LogoMark({ small }: { small?: boolean }) {
  return (
    <div className={`logomark ${small ? 'is-small' : ''}`} aria-label="STRIKE X" role="img">
      <span>STRIKE</span>
      <span className="logomark-x">X</span>
    </div>
  );
}

export function Backdrop({ grid = '#4de3ff', children }: { grid?: string; children?: ReactNode }) {
  return (
    <div className="backdrop" aria-hidden="true" style={{ ['--grid' as string]: `${grid}66` }}>
      <div className="backdrop-stars" />
      <div className="backdrop-horizon" />
      <div className="backdrop-floor" />
      {children}
    </div>
  );
}

export function ScreenHeader({ en, ja, go, right }: { en: string; ja: string; go: Go; right?: ReactNode }) {
  return (
    <header className="screen-header">
      <div className="screen-heading">
        <span className="pix accent screen-en">{en}</span>
        <h1 className="screen-ja">{ja}</h1>
      </div>
      <div className="screen-header-right">
        {right}
        <button type="button" className="btn small-btn" onClick={() => go({ name: 'title' })}>
          タイトルへ戻る
        </button>
      </div>
    </header>
  );
}

export function Stars({ n }: { n: number }) {
  return (
    <span className="stars" aria-label={`難易度 ${n} / 5`}>
      {'★'.repeat(n)}
      <span className="stars-off">{'★'.repeat(5 - n)}</span>
    </span>
  );
}

export function XPostLink({ href }: { href: string }) {
  return (
    <a className="btn center-text grow btn-x" href={href} target="_blank" rel="noopener noreferrer">
      <svg className="x-logo" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="currentColor"
          d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
        />
      </svg>
      でポスト
      <span className="visually-hidden">（新しいタブで開きます）</span>
    </a>
  );
}

/** クリップボードにコピーして結果を知らせるボタン */
export function CopyButton({ text, onDone }: { text: string; onDone: (msg: string) => void }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      onDone('結果をコピーしました');
    } catch {
      onDone('コピーできませんでした');
    }
  };
  return (
    <button type="button" className="btn center-text grow" onClick={copy}>
      結果をコピー
    </button>
  );
}
