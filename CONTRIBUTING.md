<!-- markdownlint-disable MD013 MD033 -->

# vscode-ajsbutler への貢献

<a id="contributing-to-vscode-ajsbutler"></a>

本書は [JP1/AJS Butler](README.md) の貢献者向けの入口である。製品の使い方とプライバシー情報は [README.md](README.md) と [README.en.md](README.en.md) が担う。以下で参照するリポジトリ規則とライフサイクル文書が各ポリシーを担い、本書は参照先と頻繁に使用するコマンドを記録する。

<a id="before-you-start"></a>

## 作業開始前

- Node.js 24.18.0 以降を使用する。拡張機能は Prism CLI の要件を満たすため `node >=24.18.0` を宣言している。
- リポジトリの `packageManager` フィールドで宣言された pnpm 10.33.0 を使用する。
- `pnpm install` で依存関係をインストールする。
- PR の作成前に [検証ポリシー](docs/specs/validation.md#validation-by-changed-surface) に従って
  必要な検査を実行し、ファイルを整形するコマンドの後は作業ツリーを確認する。

リポジトリは Desktop と Web の拡張機能ホストに対応する。共通コードはブラウザーで安全に動作させ、`package.json` の VS Code エンジンの対応範囲を維持する。

<a id="common-scripts"></a>

## よく使うスクリプト

`package.json` のスクリプトは pnpm で実行する。ビルド、開発、監視、テストのコマンドは Desktop と Web の双方のホストを対象とする。

| コマンド               | 用途                                                                 |
| ---------------------- | -------------------------------------------------------------------- |
| `pnpm run build`       | クリーンアップし、Desktop と Web の本番用バンドルを生成する。        |
| `pnpm run development` | 両ホストの開発用バンドルを生成する。                                 |
| `pnpm run watch`       | ソースファイルの変更時に両ホスト向けに再ビルドする。                 |
| `pnpm test`            | stable Desktop、最小サポート Desktop、Web で非 UI の検査を実行する。 |
| `pnpm run test:ui`     | 明示的にローカル UI とアクセシビリティのテストスイートを実行する。   |
| `pnpm run lint:md`     | スクリプトの既定範囲の Markdown を lint する。                       |
| `pnpm run qlty`        | qlty でリポジトリを整形し検査する。                                  |

`pnpm run qlty` は整形を含む。実行後に `git status` と `git diff` を確認し、無関係な文書を誤って含めないようにする。

<a id="desktop-web-and-browser-checks"></a>

## Desktop、Web、ブラウザーの検査

Web テストランナーとローカル UI の検査にはヘッドレス Chromium を使用する。クリーンな環境で必要な場合はブラウザーの依存関係をインストールする。

```sh
pnpm exec playwright install chromium-headless-shell
```

`pnpm test` は本番用拡張機能バンドルを両方ビルドし、テストランナーをコンパイルして Web スモーク用フィクスチャをビルドする。その後、stable Desktop のコアスイート、VS Code 1.75.0 Desktop のスモークスイート、Web のスモークスイートを実行する。失敗すると以降の工程を中止する。`pnpm run test:ui` はアクセシビリティ用フィクスチャをビルドし、ローカル UI スイートおよびパッケージ化されたワークベンチの検査を実行する。CI ではこれらの UI 検査を実行しない。テストの手法選択、合否とビジュアルテストの扱いは
[テスト戦略](docs/specs/validation.md#test-organization-and-repair) に従う。手動でブラウザー側をデバッグする場合は[リポジトリの起動構成](https://github.com/kittybbit/vscode-ajsbutler/blob/main/.vscode/launch.json)の `Launch Extension(web)` を使用する。

Desktop SDK は手動で実行ファイル、エイリアス、define ラッパーを指定せずに stable VS Code をダウンロードして起動する。Desktop テストにはグラフィカルセッションが必要であり、Linux では `xvfb-run -a pnpm test` で Xvfb 配下の全手順を実行する。ホストとブラウザーの初回ダウンロードにはネットワーク接続が必要である。

Desktop の出力はホスト起動、スイートランナーの読み込み、初期化、テストファイルの読み込み、ケースの実行と完了を示す。読み込みエラーは元の原因を保持し、ケース失敗やホスト障害は非ゼロの終了コードを返す。全スイートはテストファイルを読み込む前にコンパイル済み TypeScript のエイリアスと開発用 define を初期化する。

共通のテスト用 Webpack 設定は、アクセシビリティ用と Web スモーク用に個別のフィクスチャを提供する。スモーク用ソースはホストのエントリーを直接エクスポートする。

<a id="parser-and-antlr"></a>

## パーサーと ANTLR

通常のビルドとテストは `src/generate/parser` 配下のコミット済み生成パーサーファイルを使用する。`src/antlr/` 配下の文法、ANTLR オプションまたはジェネレーターのバージョンを変更するときは次を実行する。

```sh
pnpm run antlr4ts
```

生成パーサーの変更を文法の変更と併せてレビューする。無関係な文書作業でパーサー生成物を再生成しない。

リポジトリの [sample/](https://github.com/kittybbit/vscode-ajsbutler/tree/main/sample) には再利用可能な JP1/AJS 定義のフィクスチャがある。パーサー、正規化、ユニット一覧またはフローグラフのテストを追加する際は、大規模なその場限りの定義より優先する。

<a id="specification-driven-development"></a>

## 仕様駆動開発

非自明な変更はリポジトリの仕様駆動開発（SDD）の手順に従う。機能文書の作成・変更前に [SDD ポリシーと文書の責務](https://github.com/kittybbit/vscode-ajsbutler/blob/main/docs/specs/README.md) を確認する。恒久的な動作契約は[要求事項のユースケース](https://github.com/kittybbit/vscode-ajsbutler/tree/main/docs/requirements/use-cases)に置く。

[AGENTS.md のリポジトリ規則](https://github.com/kittybbit/vscode-ajsbutler/blob/main/AGENTS.md)はアーキテクチャ、VS Code の互換性、Web 対応、テレメトリー、検証、委譲判断の制約を定義する。機能文書や README にこれらのポリシーを重複させない。

<a id="ai-agent-guidance"></a>

## AI エージェントの利用指針

AI を利用したリポジトリ作業も人による貢献と同じ規則に従う。[Copilot の指示](https://github.com/kittybbit/vscode-ajsbutler/blob/main/.github/copilot-instructions.md)、[Codex のエージェント定義](https://github.com/kittybbit/vscode-ajsbutler/tree/main/.codex/agents)、[正式なエージェントスキル](https://github.com/kittybbit/vscode-ajsbutler/tree/main/.agents/skills)は、各エージェントの手順の入口となる。承認ゲートと範囲判断は、リポジトリの運用が責務を定めた SDD 文書に置く。

<a id="debugging-and-release"></a>

## デバッグとリリース

拡張機能ホストのデバッグには [リポジトリの起動構成](https://github.com/kittybbit/vscode-ajsbutler/blob/main/.vscode/launch.json) にある `Launch Extension` または `Launch Extension(web)` を使用する。文法の作業で使用する ANTLR デバッグ構成もそこに定義している。

リリースの準備と Marketplace への公開は [release-extension の手順](https://github.com/kittybbit/vscode-ajsbutler/blob/main/.agents/skills/release-extension/SKILL.md) に従う。保護ブランチ、バージョンとタグの確認、パッケージ検査、検証、公開承認を扱う。未レビューの作業ツリーから VSIX を公開しない。

<a id="pull-requests"></a>

## プルリクエスト

PR は一つの動作または文書の境界に絞る。利用者向けの効果、実行した検査、Desktop と Web への影響、互換性への影響、残るリスクを記載する。生成パッケージ、ローカル認証情報、環境固有のデータをコミットしない。

<!-- markdownlint-enable MD013 MD033 -->
