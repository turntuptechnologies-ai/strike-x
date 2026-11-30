import type { Go } from '../App';
import { STAGES } from '../game/config';
import { isUnlocked } from '../game/rules';
import { type SaveData, hiScore } from '../game/save';
import { ScreenHeader } from './parts';

export function Ranking({ save, go }: { save: SaveData; go: Go }) {
  return (
    <main className="screen ranking">
      <ScreenHeader en="RANKING" ja="自己ベスト" go={go} />
      <p className="muted small">記録はこのブラウザの中だけに保存されます。どこにも送信しません。</p>
      <table className="rank-table">
        <thead>
          <tr>
            <th scope="col">ステージ</th>
            <th scope="col">ランク</th>
            <th scope="col" className="num">
              ベストスコア
            </th>
          </tr>
        </thead>
        <tbody>
          {STAGES.map((s) => (
            <tr key={s.id}>
              <th scope="row">
                <span className="pix small accent">{s.no}</span> {isUnlocked(s.id, save.cleared) ? s.name : '？？？'}
              </th>
              <td className="pix rank-cell">{save.cleared[s.id] ?? '-'}</td>
              <td className="pix num">{save.best[s.id] !== undefined ? String(save.best[s.id]).padStart(7, '0') : '-------'}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">合計</th>
            <td />
            <td className="pix num score-c">{String(hiScore(save)).padStart(7, '0')}</td>
          </tr>
        </tfoot>
      </table>
    </main>
  );
}
