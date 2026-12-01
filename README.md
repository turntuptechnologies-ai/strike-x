# STRIKE X ― 押させたいあなた vs 閉じたい私

ダークパターン広告の「本物の×」だけを撃ち抜く、ブラウザで遊べる広告迎撃シューティング。
目立つ「閉じる」ボタンほど罠。偽ボタンや広告本体を撃つと広告サイトに飛ばされ、広告が分裂して画面を埋めていく。

**遊ぶ:** https://turntuptechnologies-ai.github.io/strike-x/

## 遊び方

| 操作 | PC | スマホ |
| --- | --- | --- |
| 射撃 | クリック / Space | タップ |
| 照準 | マウス / 矢印キー・WASD | ドラッグ |
| スキャナー（罠の正体と拡大レンズ） | Shift / 右クリック長押し | 長押し（離すと射撃） |
| ADBLOCKボム | B | 右下のボタン |
| ポーズ | Esc / P | 右上の II |

- 本物の×に命中で +100 × コンボ倍率。×が出た瞬間に撃てば JUST STRIKE +300。
- 偽ボタン・広告本体は −500、コンボ切れ、画面占有率 +15%、子広告が分裂。
- 画面占有率が 100% になるとゲームオーバー。
- HARD モード（ルートマップで切り替え）：敵が速く多い、丸い背景の「偽の×」が混ざる、ボスの×の位置がランダム、ミスの代償が倍。スコアは 1.5 倍で、記録は NORMAL と別。
- 5 ステージ（ルート分岐あり）、敵 7 種＋ボス 5 体。クリアランク・ベストスコア・図鑑はブラウザの localStorage にだけ保存する。

## Stack

Vite + React + TypeScript。ゲーム本体は Canvas 2D（`src/game/`）、メニュー画面は React（`src/screens/`）。効果音は WebAudio で合成。

## Development

パッケージマネージャーは pnpm（版は `package.json` の `packageManager` で固定）。公開から3日たっていない版は入れない・依存のインストール時スクリプトは実行しない設定を `pnpm-workspace.yaml` に書いている。

```sh
pnpm install
pnpm dev           # 開発サーバー
pnpm test          # Vitest（ルール・当たり判定・ゲーム進行）
pnpm typecheck
pnpm build         # dist/ に出力
```

URL に `?debug` を付けるとプレイ中のゲーム状態を `window.__strikeX` に公開する（動作確認用）。

`main` への push で GitHub Actions がテスト・ビルドし、GitHub Pages に公開する。

## Layout

```
src/game/      ゲームのロジック（engine / ads / rules / render / config / save / audio）
src/screens/   タイトル・ルートマップ・プレイ・リザルト・図鑑・遊び方・ランキング
```

## License

MIT
