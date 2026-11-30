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
