import { useState } from 'react';
import type { Go } from '../App';
import { ENEMIES, ROUTES, STAGES, stageById } from '../game/config';
import { isUnlocked } from '../game/rules';
import type { SaveData } from '../game/save';
import type { StageId } from '../game/types';
import { ScreenHeader, Stars } from './parts';

interface Props {
  save: SaveData;
  go: Go;
  play: (s: StageId) => void;
  focus?: StageId;
}

const MAP_W = 900;
const MAP_H = 640;

export function Stages({ save, go, play, focus }: Props) {
  const firstOpen = STAGES.find((s) => isUnlocked(s.id, save.cleared) && save.cleared[s.id] === undefined)?.id ?? 's1';
  const [sel, setSel] = useState<StageId>(focus ?? firstOpen);
  const st = stageById(sel);
  const open = isUnlocked(sel, save.cleared);
  const kinds = [...new Set(st.pool.map((p) => p.kind))];

  return (
    <main className="screen stages">
      <ScreenHeader en="ROUTE MAP" ja="インターネット航路" go={go} />
      <div className="stages-body">
        <div className="routemap">
          <svg className="routemap-lines" viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true">
            {ROUTES.map(([a, b]) => {
              const A = stageById(a).map;
              const B = stageById(b).map;
              const lit = save.cleared[a] !== undefined && isUnlocked(b, save.cleared);
              return (
                <line
                  key={`${a}-${b}`}
                  x1={A.x}
                  y1={A.y - 60}
                  x2={B.x}
                  y2={B.y - 60}
                  stroke={lit ? '#4de3ff' : '#3f4a8a'}
                  strokeWidth={3}
                  strokeDasharray={lit ? undefined : '8 8'}
                />
              );
            })}
          </svg>
          {STAGES.map((s) => {
            const cleared = save.cleared[s.id];
            const unlocked = isUnlocked(s.id, save.cleared);
            const state = s.id === sel ? 'sel' : cleared ? 'done' : unlocked ? 'open' : 'off';
            return (
              <button
                type="button"
                key={s.id}
                className={`node node-${state}`}
                style={{ left: `${(s.map.x / MAP_W) * 100}%`, top: `${((s.map.y - 60) / MAP_H) * 100}%` }}
                onClick={() => setSel(s.id)}
                aria-pressed={s.id === sel}
              >
                <span className="node-dot pix">{cleared ?? s.no}</span>
                <span className="node-name">
                  {s.no} {s.name}
                </span>
                <span className="node-sub">{cleared ? `クリア（${cleared}）` : unlocked ? '出撃可能' : s.unlockText + 'で解放'}</span>
              </button>
            );
          })}
        </div>

        <aside className="stage-panel" aria-live="polite">
          <div className="pix fake-c small">STAGE {st.no}</div>
          <h2 className="stage-name">{st.name}</h2>
          <p className="stage-desc">{st.desc}</p>
          <div className="row-between rule-top">
            <span>難易度</span>
            <Stars n={st.stars} />
          </div>
          <div>出現する広告</div>
          <div className="chips">
            {kinds.map((k) => (
              <span key={k} className="chip">
                {save.dex.includes(k) ? ENEMIES[k].name : '？？？'}
              </span>
            ))}
          </div>
          <div className="row-between">
            <span>BOSS</span>
            <span className="damage-c">{save.dex.includes(st.boss.id) ? st.boss.name : '？？？'}</span>
          </div>
          <div className="row-between">
            <span>ベストスコア</span>
            <span className="pix small muted">{save.best[st.id] !== undefined ? String(save.best[st.id]).padStart(7, '0') : '-------'}</span>
          </div>
          {open ? (
            <button type="button" className="btn primary center-text stage-go" onClick={() => play(st.id)}>
              出撃 ▶
            </button>
          ) : (
            <p className="stage-locked">{st.unlockText}で解放</p>
          )}
        </aside>
      </div>
      <p className="muted small stages-foot">クリアしたランクで次のルートが分岐　●クリア済　◎選択中　○未踏</p>
    </main>
  );
}
