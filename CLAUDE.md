# strike-x

ダークパターン広告の「本物の×」だけを撃ち抜くブラウザゲーム。Vite + React + TypeScript、ゲーム本体は Canvas 2D。

## 進め方

- 変更は必ず **Issue → ブランチ → PR → squash merge** の順で行う。`main` へ直接 push しない（ruleset で禁止している）。
- ブランチ名は `<type>/<Issue番号>-<短い説明>`（例: `fix/12-boss-hitbox`）。
- コミットと PR タイトルは Conventional Commits（`feat:` `fix:` `chore:` など）。Issue・PR は日本語で書く。
- PR 本文に `Closes #<番号>` を書く。CI の `build`（型チェック・テスト・ビルド）が通らないとマージできない。
- マージすると GitHub Actions が GitHub Pages に公開する。

## コマンド

```sh
pnpm install
pnpm dev
pnpm typecheck
pnpm test
pnpm build
```

- パッケージマネージャーは pnpm。npm / yarn は使わない（`package-lock.json` を作らない）。
- `pnpm-workspace.yaml` の `minimumReleaseAge`（3日）と `onlyBuiltDependencies`（空）はサプライチェーン対策。インストール時スクリプトが必要な依存を足すときは、`pnpm approve-builds` で中身を確かめてから許可リストに追加する。

## 構成

- `src/game/` ゲームのロジック（engine / ads / rules / render / config / save / audio）。ルールと当たり判定は `game.test.ts` でテストする。
- `src/screens/` React の画面。
- URL に `?debug` を付けると `window.__strikeX` にゲーム状態を公開する（ブラウザでの動作確認用）。
