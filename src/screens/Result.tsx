import { useState } from 'react';
import type { Go, PlayFn } from '../App';
import { ENEMIES, STAGES, stageById } from '../game/config';
import { accuracy, nextStage, titleFor } from '../game/rules';
import { clipboardText, shareText, xIntentUrl } from '../game/share';
import { CopyButton, XPostLink } from './parts';
import { type SaveData, progressCleared } from '../game/save';
import type { AdKind, Difficulty, Rank, RunStats, StageId } from '../game/types';

interface Props {
  stage: StageId;
  stats: RunStats;
  rank: Rank;
  newBest: boolean;
  discovered: string[];
  difficulty: Difficulty;
  save: SaveData;
  go: Go;
  play: PlayFn;
}

function discoveredName(key: string): string {
  if (key in ENEMIES) {
    const e = ENEMIES[key as AdKind];
    return `No.${e.no} ${e.name}`;
  }
  const s = STAGES.find((st) => st.boss.id === key);
  return s ? `BOSS ${s.boss.name}` : key;
}

export function Result({ stage, stats, rank, newBest, discovered, difficulty, save, go, play }: Props) {
  const hard = difficulty === 'hard';
  const st = stageById(stage);
  const { title, note } = titleFor(rank, stats);
  const next = nextStage(stage, progressCleared(save));
  const [shared, setShared] = useState('');
  const rows = [
    { label: '撃墜した広告', value: String(stats.kills), color: '#ffffff' },
    { label: '本物の×命中率', value: `${Math.round(accuracy(stats) * 100)}%`, color: '#4de3ff' },
    { label: '誤クリック', value: String(stats.misclicks), color: '#ff5c7a' },
    { label: '最大STRIKE COMBO', value: `×${stats.maxCombo}`, color: '#ffcc00' },
    { label: '最終画面占有率', value: `${stats.occupancy}%`, color: '#b6ff5c' },
  ];

  const text = shareText({ stageNo: st.no, stageName: st.name, rank, score: stats.score, misclicks: stats.misclicks, title, hard });

  return (
    <main className="screen result">
      <div className="result-main">
        <p className="result-stage">
          STAGE {st.no}　{st.name}
          {hard && <span className="badge badge-hard">HARD</span>}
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
            <button type="button" className="btn primary center-text" autoFocus onClick={() => play(next, difficulty)}>
              次のステージへ ▶
            </button>
          ) : (
            <button type="button" className="btn primary center-text" autoFocus onClick={() => go({ name: 'stages' })}>
              ルートマップへ ▶
            </button>
          )}
          <div className="row-gap">
            <button type="button" className="btn center-text grow" onClick={() => play(stage, difficulty)}>
              リトライ
            </button>
            <XPostLink href={xIntentUrl(text)} />
          </div>
          <div className="row-gap">
            <button type="button" className="btn center-text grow" onClick={() => go({ name: 'stages', focus: stage })}>
              ルートマップ
            </button>
            <CopyButton text={clipboardText(text)} onDone={setShared} />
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
