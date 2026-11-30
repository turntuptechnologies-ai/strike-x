import type { Go } from '../App';
import { STAGES } from '../game/config';
import { isUnlocked } from '../game/rules';
import { type SaveData, hiScore, progressCleared } from '../game/save';
import { ScreenHeader } from './parts';

const pad = (n: number | undefined) => (n !== undefined ? String(n).padStart(7, '0') : '-------');

export function Ranking({ save, go }: { save: SaveData; go: Go }) {
  const progress = progressCleared(save);
  return (
    <main className="screen ranking">
      <ScreenHeader en="RANKING" ja="自己ベスト" go={go} />
      <p className="muted small">記録はこのブラウザの中だけに保存されます。どこにも送信しません。</p>
      <div className="rank-wrap">
        <table className="rank-table">
          <thead>
            <tr>
              <th scope="col" rowSpan={2}>
                ステージ
              </th>
              <th scope="colgroup" colSpan={2} className="center">
                NORMAL
              </th>
              <th scope="colgroup" colSpan={2} className="center damage-c">
                HARD
              </th>
            </tr>
            <tr>
              <th scope="col">ランク</th>
              <th scope="col" className="num">
                ベスト
              </th>
              <th scope="col">ランク</th>
              <th scope="col" className="num">
                ベスト
              </th>
            </tr>
          </thead>
          <tbody>
            {STAGES.map((s) => (
              <tr key={s.id}>
                <th scope="row">
                  <span className="pix small accent">{s.no}</span> {isUnlocked(s.id, progress) ? s.name : '？？？'}
                </th>
                <td className="pix rank-cell">{save.cleared[s.id] ?? '-'}</td>
                <td className="pix num">{pad(save.best[s.id])}</td>
                <td className="pix rank-cell damage-c">{save.hard.cleared[s.id] ?? '-'}</td>
                <td className="pix num">{pad(save.hard.best[s.id])}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">合計</th>
              <td />
              <td className="pix num score-c">{pad(hiScore(save, 'normal'))}</td>
              <td />
              <td className="pix num score-c">{pad(hiScore(save, 'hard'))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </main>
  );
}
