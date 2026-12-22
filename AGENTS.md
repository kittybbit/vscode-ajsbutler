# AGENTS.md

<!-- markdownlint-disable MD033 -->

<a id="project"></a>

## プロジェクト

本 VS Code 拡張機能は Desktop と Web で JP1/AJS3 の定義ファイルを閲覧・分析する。
パーサー、一覧、フロー、CSV 出力、ユニット定義、診断、ホバー、ナビゲーション、
WebAPI インポート、意味差分とレポート、テレメトリーの動作を維持する。
動作を変えずに依存関係を近代化する。

<a id="compatibility-and-architecture"></a>

## 互換性とアーキテクチャ

- `package.json` の `engines.vscode` は最低サポートバージョンである。
  安易に引き上げず、そのバージョンで利用できない API を使用しない。
- 共通の本番コードは Desktop と Web に対応し、Node の組み込みモジュールを
  インポートしない。注入された機能またはブラウザー対応のアダプターを使用する。
- Domain は外側のレイヤー、VS Code、UI フレームワークをインポートしない。
  Application は Infrastructure、Presentation、Bootstrap をインポートしない。
  Presentation は Domain、Infrastructure、Bootstrap をインポートしない。
  Infrastructure は Presentation、Bootstrap をインポートしない。
  Infrastructure の具体的な依存は Infrastructure または Bootstrap のみで使用する。
- 生成パーサーコードと ANTLR は `src/infrastructure/parser` 配下でのみ利用し、
  `AjsRawUnit` もそこに置く。`src/domain/models/units` 配下の廃止済みラッパーを復活させない。
- VS Code のインポートは `src/extension.ts`、Bootstrap、Infrastructure、
  `presentation/vscode` に限定する。UI フレームワークは `presentation/webview` に限定する。
  コンポーネントには DTO とビューモデルを使用し、パーサーデータを直接渡さない。
- テレメトリー SDK は Infrastructure のアダプターに置く。
  Application のファクトリーは Application または Bootstrap のみが呼び出し、
  Infrastructure の実装は Infrastructure または Bootstrap のみで生成する。
- アーキテクチャ依存テストは、インポート、生成、パーサー、テレメトリーおよび
  レイヤーに関する全カタログを例外なしで適用する。
  恒久的な責務と依存関係の規則は [アーキテクチャ](docs/specs/architecture.md) を参照する。

本番ソースは `src/domain`、`src/application`、`src/infrastructure`、
`src/presentation`、`src/bootstrap`、`src/resource` に置く。

<a id="sdd-workflow"></a>

## SDD の手順

- 動作を維持する。一度に一つのユースケースを対象に、小さな縦断スライスと
  レビューしやすい変更を優先する。大規模なコード構造変更の前に必要な動作の網羅性を確保する。
- SDD は非自明な変更における唯一の標準である。`docs/specs/README.md` は
  自明な変更の判断基準、SDD 基本ゲート、文書の責務、承認、詳細ポリシーの読み込み索引を担う。
- 実行コード、テスト、生成物、設定を変更する前に、選択機能の `TASKS.md` に
  独立レビューと承認方式に従い確定した実装スライスを必要とする。
  範囲、設計、重要な影響、承認境界の変更は Main に戻して再計画する。
  表示文言・ラベル・a11y・レイアウトだけの限定修正は基本ポリシーの限定改訂を適用する。
- 既存の承認境界内で決定的な検査の不備を直す場合は、再計画せず
  `docs/specs/validation.md` の修正ループに従う。
- 計画、実装、レビューで `Solution Shape` を記録する。その定義と停止条件は
  [アーキテクチャ](docs/specs/architecture.md)、検証と証跡は SDD ポリシーを参照する。
- [テスト戦略](docs/specs/validation.md#test-organization-and-repair) と
  [変更面ごとの検証](docs/specs/validation.md#validation-by-changed-surface) に従う。
  パーサー、一覧、フロー、CSV、アダプターの変更では影響する境界の契約を検証する。
- `engines.vscode` を互換性の契約として扱う。共通契約、Bootstrap、拡張機能の
  エントリーポイントが変更される場合は Desktop と Web を検証する。
- テレメトリーではプライバシーに配慮し、`TelemetryPort` を通じてカタログに登録された
  Application のイベントのみを送信する。生のイベント名やプロパティマップを送信する
  インターフェースを公開せず、定義内容、パス、個人識別子を送信しない。
- 恒久文書を変更する前に、重複のない再利用可能な現行の動作、設計またはリポジトリポリシーのみに
  絞る。SDD の恒久文書ゲートを参照する。

<a id="repository-rules"></a>

## リポジトリ規則

- TypeScript と明示的なエクスポート API 型を使用する。純粋な Domain・Application 関数、
  小さな関数、JP1/AJS の用語に即した名前を優先する。
- パーサーとドメインのロジックを UI の表示整形から分離する。
- アーキテクチャの例外追加、UI へのパーサー内部情報の混入、Domain からの `vscode` の
  インポート、移行計画のない大規模な書き換え、非自明なアーキテクチャ作業での必須検査の省略、
  明示された要求のない利用者向け動作の削除を禁止する。
- `CHANGELOG.md` は SDD ポリシーの基準に従う場合のみ更新する。
- 調査、検索、Git、パッケージスクリプト、テスト、ビルド、型検査、ブラウザーツールには
  原則として `rtk` を使用する。適切なプロキシがない、厳密な生の出力が必要、
  または対話型コマンドの場合のみネイティブコマンドを使用する。
- 専用の機能ブランチを使用する。`docs/...` は文書専用の変更に限る。
  Verify の文書専用許可リストは `docs/**`、`README.md`、
  `.codex/**/*.md`、`.github/**/*.md` である。
  変更範囲が許可リストを越える場合、文書ブランチの名前を変更または作り直す。
- 作業終了時に変更、検査、互換性のリスク、残る作業を報告する。

<a id="ai-agent-routing-guide"></a>

## AI エージェントの委譲ガイド

`AGENTS.md` はリポジトリ制約と Main の委譲判断を担う。SDD の基本契約、
文書の責務、読み込み索引は [`docs/specs/README.md`](docs/specs/README.md)、
検証の詳細は [`validation.md`](docs/specs/validation.md)、証跡の詳細は
[`evidence.md`](docs/specs/evidence.md) に置く。
`.codex/agents/*.toml` の役割定義は権限、手順、許可される入力、禁止事項、成果、
停止条件を担う。モデルと推論レベルは起動時に Main が選択する。
SDD のライフサイクルにおける意味的な操作は明示的な役割委譲を使用する。
機械的なコミットゲートは基本ポリシーに従い Main が担う。それらの操作には
検出可能なスキルやスキル呼び出し用のアダプターはない。
`.agent.md` と `.github/copilot-instructions.md` は入口である。

Main が既定の入口となる。議論、調査、分析、アーキテクチャや設計の比較、説明、
トラブルシューティング、範囲の明確化、発想、非公式なフィードバック、要約、
指示の準備、委譲判断は Main が担当する。話題が SDD であることだけでは役割を起動しない。
SDD の基準で許される自明な変更も Main が担当できる。
Main は機能の選択、調整、承認証跡、範囲・設計の判断、統合、最終検証、利用者との対話を担う。
作業を分類し、承認方式に従って承認を調整し、結果を引き継ぐために必要な状態を確認できる。
利用者は安全な正式操作の役割を指定できる。安全性、承認ゲート、役割の責務を優先する。
Main は基本ポリシーの機械的なコミットゲートを直接実行する。委譲すべき意味的な
ライフサイクル手順の実施、役割を装うこと、内部で役割を兼務すること、
役割に責務のある成果物の編集を禁止する。各子エージェントはポリシー所定の
引き継ぎ記録を Main に返し、別の役割を呼び出したり起動したりしない。
Main は期待成果、受入条件、権限・制約と停止条件を明示し、担当役に必要十分な文脈と
有効な証跡を渡す。独立性と証跡の鮮度を維持し、既存文脈の継続、新規コンテキストと
参照手段を状況に応じて選ぶ。不要な重複を避け、必要な確認や再取得は行う。
Main は委譲の都度、作業の種類・複雑性・リスクに適したモデルと推論レベルを選択し、
実行環境が対応する場合は起動時に明示する。
選択基準は [SDD 基本ポリシー](docs/specs/README.md#agent-model-selection) に従う。
状態と承認ゲートを確認し、次の役割を選択して結果を待ってから再び委譲する。
基本ポリシーの標準スタック契約に沿って、スタックの公開とマージを調整する。
利用者が正式な操作を依頼した場合と、進行中の手順が次の工程を必要とする場合に委譲する。

<!-- markdownlint-disable MD013 MD060 -->

| 操作                                                     | 担当                                                                                                                                      |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 機能受付                                                 | `feature-author`                                                                                                                          |
| 計画・再計画・限定改訂                                   | 対応するモードの `planner`                                                                                                                |
| 計画・限定改訂レビュー                                   | 読み取り専用の `plan-reviewer`。Main が Findings を `planner` に返す                                                                      |
| 承認済み計画・再計画・限定改訂のコミット                 | Main。明示的に委譲したゲートのみ `approval-committer`                                                                                     |
| 承認済みの一つのスライス・限定改訂の実装                 | `implementer`                                                                                                                             |
| 実装レビュー                                             | 読み取り専用の `implementation-reviewer`。Main が Findings を成果物の作成者（`implementer`、終了時の編集の場合は `feature-closer`）に返す |
| `Ready` と承認方式に従った完了コミット                   | Main。明示的に委譲したゲートのみ `approval-committer`                                                                                     |
| 全スライスのコミット後の Feature Exit                    | `feature-closer`                                                                                                                          |
| `Close` と明示的な Closure Approval 後の機能終了コミット | Main。明示的に委譲したゲートのみ `approval-committer`                                                                                     |

<!-- markdownlint-enable MD013 MD060 -->

`docs/specs/README.md` が各操作の前提条件、承認境界、コミットゲートを定義する。
リリース作業は SDD の対象外であり、拡張機能のリリース時にのみ
`release-extension` の手順を使用する。

入口は以下のとおり。

- Copilot CLI: `.github/copilot-instructions.md`
- Codex の役割契約と手順: `.codex/agents/*.toml`
- リリース手順: `.agents/skills/release-extension/SKILL.md`
- SDD ポリシー: `docs/specs/README.md`

<!-- markdownlint-disable MD013 MD060 -->

| 主担当 | 作業                                                                  | 代替                           |
| ------ | --------------------------------------------------------------------- | ------------------------------ |
| Codex  | SDD、リポジトリ分析、アーキテクチャ、VS Code、Webview                 | 複雑または体系的な検索には CLI |
| CLI    | 自動化、CI/CD、バッチ処理、範囲と引き継ぎが明確になった後の複雑な操作 | Codex                          |

<!-- markdownlint-enable MD013 MD060 -->

代替はトークン・セッションの喪失、範囲拡大、主担当にない機能が必要な場合に限る。
全エージェントが同一のリポジトリ規則と SDD 規則に従う。

<a id="repository-specific-guidance"></a>

## リポジトリ固有の指針

- 例外ゼロのアーキテクチャテストカタログを承認されたアーキテクチャ判断に合わせる。
- 読み取り専用 WebAPI インポートは、機能の責務を持つ文書に実環境の証跡と十分な
  利用者フィードバックを記録するまでベータ版に維持する。
