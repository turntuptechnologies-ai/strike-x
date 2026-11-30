import { useState } from 'react';
import type { Go } from '../App';
import { ENEMIES, STAGES, stageById } from '../game/config';
import { accuracy, nextStage, titleFor } from '../game/rules';
import { shareClipboardText, xIntentUrl } from '../game/share';
import type { SaveData } from '../game/save';
import type { AdKind, Rank, RunStats, StageId } from '../game/types';

interface Props {
  stage: StageId;
  stats: RunStats;
  rank: Rank;
  newBest: boolean;
  discovered: string[];
  save: SaveData;
  go: Go;
  play: (s: StageId) => void;
}

function discoveredName(key: string): string {
  if (key in ENEMIES) {
    const e = ENEMIES[key as AdKind];
    return `No.${e.no} ${e.name}`;
  }
  const s = STAGES.find((st) => st.boss.id === key);
  return s ? `BOSS ${s.boss.name}` : key;
}

export function Result({ stage, stats, rank, newBest, discovered, save, go, play }: Props) {
  const st = stageById(stage);
  const { title, note } = titleFor(rank, stats);
  const next = nextStage(stage, save.cleared);
  const [shared, setShared] = useState('');
  const rows = [
    { label: '撃墜した広告', value: String(stats.kills), color: '#ffffff' },
    { label: '本物の×命中率', value: `${Math.round(accuracy(stats) * 100)}%`, color: '#4de3ff' },
    { label: '誤クリック', value: String(stats.misclicks), color: '#ff5c7a' },
    { label: '最大STRIKE COMBO', value: `×${stats.maxCombo}`, color: '#ffcc00' },
    { label: '最終画面占有率', value: `${stats.occupancy}%`, color: '#b6ff5c' },
  ];

  const shareInput = { stageNo: st.no, stageName: st.name, rank, score: stats.score, misclicks: stats.misclicks, title };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareClipboardText(shareInput));
      setShared('結果をコピーしました');
    } catch {
      setShared('コピーできませんでした');
    }
  };

  return (
    <main className="screen result">
      <div className="result-main">
        <p className="result-stage">
          STAGE {st.no}　{st.name}
        </p>
        <h1 className="pix result-title">STAGE CLEAR</h1>
        <div className="result-rows">
          {rows.map((r) => (
            <div key={r.label} className="result-row">
              <span>{r.label}</span>
              <span className="pix" style={{ color: r.color }}>
                {r.value}
              </span>
            </div>
          ))}
        </div>
        <div className="result-total">
          <span>TOTAL SCORE{newBest && <span className="badge">NEW BEST</span>}</span>
          <span className="pix score-c">{String(stats.score).padStart(7, '0')}</span>
        </div>
      </div>
      <div className="result-side">
        <div className="rank-box">
          <div className="muted small">RANK</div>
          <div className="pix rank-letter">{rank}</div>
          <div className="rank-title">称号：{title}</div>
          <div className="small center">{note}</div>
        </div>
        {discovered.length > 0 && (
          <div className="discover">
            新しい敵を発見：
            {discovered.map((d) => (
              <div key={d}>{discoveredName(d)} ― 図鑑に登録しました</div>
            ))}
          </div>
        )}
        <div className="stack result-actions">
          {next ? (
            <button type="button" className="btn primary center-text" autoFocus onClick={() => play(next)}>
              次のステージへ ▶
            </button>
          ) : (
            <button type="button" className="btn primary center-text" autoFocus onClick={() => go({ name: 'stages' })}>
              ルートマップへ ▶
            </button>
          )}
          <div className="row-gap">
            <button type="button" className="btn center-text grow" onClick={() => play(stage)}>
              リトライ
            </button>
            <a className="btn center-text grow btn-x" href={xIntentUrl(shareInput)} target="_blank" rel="noopener noreferrer">
              <svg className="x-logo" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
                />
              </svg>
              でポスト
              <span className="visually-hidden">（新しいタブで開きます）</span>
            </a>
          </div>
          <div className="row-gap">
            <button type="button" className="btn center-text grow" onClick={() => go({ name: 'stages', focus: stage })}>
              ルートマップ
            </button>
            <button type="button" className="btn center-text grow" onClick={copy}>
              結果をコピー
            </button>
          </div>
          {shared && (
            <p className="small muted" role="status">
              {shared}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
