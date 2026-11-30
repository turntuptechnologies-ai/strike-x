import type { Go } from '../App';
import { ScreenHeader } from './parts';

export function HowTo({ go }: { go: Go }) {
  return (
    <main className="screen howto">
      <ScreenHeader en="HOW TO PLAY" ja="遊び方" go={go} />
      <div className="cards3">
        <section className="card">
          <div className="pix score-c small">1</div>
          <div className="card-visual">
            <svg width="88" height="88" viewBox="0 0 88 88" fill="none" stroke="#4de3ff" strokeWidth="3" aria-hidden="true">
              <path d="M4 22V4h18M66 4h18v18M84 66v18H66M22 84H4V66" />
            </svg>
            <svg className="abs-center" width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="#4de3ff" strokeWidth="2" aria-hidden="true">
              <path d="M2 12V2h10M32 2h10v10M42 32v10H32M12 42H2V32" />
              <path d="M22 16v12M16 22h12" />
            </svg>
          </div>
          <h2 className="card-title">照準を合わせて撃つ</h2>
          <p className="card-text">マウスで照準を動かしてクリックで射撃。スマホはタップした場所へ撃つ。キーボードなら矢印キーと Space。</p>
        </section>
        <section className="card">
          <div className="pix score-c small">2</div>
          <div className="card-visual">
            <div className="mini-ad">
              <span className="mini-ad-x">×</span>
              <span className="mini-ad-ring" />
              セール開催中！
              <span className="mini-ad-btn">閉じる</span>
            </div>
          </div>
          <h2 className="card-title">本物の「×」を見極める</h2>
          <p className="card-text">本物は小さい・薄い・隅にある。目立つ「閉じる」ボタンほど怪しい。広告本体を撃つと広告サイトに飛ばされる。</p>
        </section>
        <section className="card">
          <div className="pix score-c small">3</div>
          <div className="card-visual row-gap">
            <span className="bomb-icon" aria-hidden="true">
              ×
            </span>
            <span className="muted">[B]</span>
            <span className="scan-icon" aria-hidden="true" />
            <span className="muted">[Shift]</span>
          </div>
          <h2 className="card-title">ボムとスキャナー</h2>
          <p className="card-text">
            ADBLOCKボムは画面の広告をまとめて消す（最大3つ、20コンボごとに補充）。スキャナーは押している間、罠の正体と拡大レンズを表示する。
          </p>
        </section>
      </div>

      <div className="tables">
        <section className="table">
          <h2 className="score-c">スコア</h2>
          <div className="row-between">
            <span>本物の×に命中</span>
            <span className="accent">+100 × コンボ倍率</span>
          </div>
          <div className="row-between">
            <span>×が出た瞬間に命中</span>
            <span className="accent">JUST STRIKE +300</span>
          </div>
          <div className="row-between">
            <span>偽ボタン・広告本体に命中</span>
            <span className="damage-c">−500・コンボ切れ</span>
          </div>
        </section>
        <section className="table">
          <h2 className="score-c">画面占有率</h2>
          <div className="row-between">
            <span>広告が画面に残る</span>
            <span className="fake-c">じわじわ上昇</span>
          </div>
          <div className="row-between">
            <span>誤クリック</span>
            <span className="damage-c">+15%・子広告が分裂</span>
          </div>
          <div className="row-between">
            <span>100% に達する</span>
            <span className="damage-c">ゲームオーバー</span>
          </div>
        </section>
        <section className="table">
          <h2 className="damage-c">HARD モード</h2>
          <div className="row-between">
            <span>広告</span>
            <span className="muted">出る間隔が短く数も多い。逃げる×・追ってくるバナーも速い</span>
          </div>
          <div className="row-between">
            <span>偽の×</span>
            <span className="muted">丸い背景付きの目立つ×は広告画像の一部。撃つと誤クリック</span>
          </div>
          <div className="row-between">
            <span>ボス</span>
            <span className="muted">本物の×が4隅のどこかにランダムに出て、すぐ隠れる</span>
          </div>
          <div className="row-between">
            <span>代償と報酬</span>
            <span className="muted">誤クリック −1000・占有率 +20%。ボム1個・コンティニュー1回。スコア1.5倍</span>
          </div>
        </section>
        <section className="table">
          <h2 className="score-c">操作</h2>
          <div className="row-between">
            <span>PC</span>
            <span className="muted">クリック射撃 / 右クリック長押し・Shift スキャン / B ボム / Esc ポーズ</span>
          </div>
          <div className="row-between">
            <span>スマホ</span>
            <span className="muted">タップ射撃 / ドラッグで照準移動 / 長押しで拡大レンズ、離すと射撃</span>
          </div>
        </section>
      </div>
    </main>
  );
}
