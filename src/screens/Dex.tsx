import type { Go } from '../App';
import { DEX_TOTAL, ENEMIES, ENEMY_ORDER, STAGES } from '../game/config';
import type { SaveData } from '../game/save';
import type { AdKind } from '../game/types';
import { ScreenHeader } from './parts';

/** 図鑑カードの小さな見本。×の位置と大きさを敵ごとに変える */
const SAMPLE: Record<AdKind, { text: string; x: React.CSSProperties }> = {
  tiny: { text: '今だけ90%OFF', x: { right: 2, top: 0, fontSize: 7 } },
  flee: { text: '限定クーポン', x: { left: 4, bottom: 2, fontSize: 12 } },
  fakeClose: { text: '［ 閉じる ］', x: { left: 4, top: 0, fontSize: 9 } },
  countdown: { text: '5秒後にスキップ', x: { right: 4, top: 0, fontSize: 0 } },
  cookie: { text: '［同意する］', x: { right: 6, bottom: 2, fontSize: 8 } },
  overlay: { text: '（何も見えない）', x: { right: 3, top: 0, fontSize: 7 } },
  track: { text: '▼ 追ってきます', x: { right: 3, top: 0, fontSize: 9 } },
};

export function Dex({ save, go }: { save: SaveData; go: Go }) {
  const found = ENEMY_ORDER.filter((k) => save.dex.includes(k)).length + STAGES.filter((s) => save.dex.includes(s.boss.id)).length;
  return (
    <main className="screen dex">
      <ScreenHeader en="AD-DEX" ja="敵図鑑 ― ダークパターン広告" go={go} right={<span className="muted small">{found} / {DEX_TOTAL} 種 発見</span>} />
      <div className="dex-grid">
        {ENEMY_ORDER.map((k) => {
          const e = ENEMIES[k];
          const known = save.dex.includes(k);
          return (
            <article key={k} className={`card dex-card ${known ? '' : 'is-unknown'}`}>
              <div className="dex-visual">
                <span className="pix dex-no">{e.no}</span>
                <div className="dex-ad">
                  {known ? SAMPLE[k].text : '？？？'}
                  {known && (
                    <span className="dex-ad-x" style={SAMPLE[k].x}>
                      ×
                    </span>
                  )}
                </div>
              </div>
              <div className="row-between baseline">
                <h2 className="dex-name">{known ? e.name : '？？？'}</h2>
                <span className="score-c small">{known ? e.kind : ''}</span>
              </div>
              <p className="card-text">{known ? e.desc : 'まだ出会っていない広告。ステージを進めると現れる。'}</p>
              {known && <p className="dex-tip">攻略：{e.tip}</p>}
            </article>
          );
        })}
        {STAGES.map((s) => {
          const known = save.dex.includes(s.boss.id);
          return (
            <article key={s.boss.id} className={`card dex-card is-boss ${known ? '' : 'is-unknown'}`}>
              <div className="dex-visual" style={known ? { background: `linear-gradient(135deg, ${s.boss.accent[0]}, ${s.boss.accent[1]})` } : undefined}>
                <span className="pix dex-no">BOSS</span>
                <span className="dex-boss-head">{known ? s.boss.headline.split('\n')[0] : '？？？'}</span>
              </div>
              <div className="row-between baseline">
                <h2 className="dex-name">{known ? s.boss.name : '？？？'}</h2>
                <span className="damage-c small">STAGE {s.no}</span>
              </div>
              <p className="card-text">
                {known ? `偽ボタン「${s.boss.fakeButtons.join('」「')}」で誘う全画面広告。本物の×はフェーズごとに場所を変える。` : 'ステージの最後に待ち受ける。'}
              </p>
              {known && <p className="dex-tip">攻略：カウントが0になった瞬間を撃つ。PHASE 3 は迫ってくる前に</p>}
            </article>
          );
        })}
      </div>
    </main>
  );
}
