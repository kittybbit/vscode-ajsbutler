# 機能タスク：SDD 文書とエージェント設定の日本語化

## エージェントへの要点

- 目的は [仕様](SPECS.md) に記載した日本語化、固定モデル指定の削除、
  公式ガイドとの整合である。
- 現在の作業は独立レビュー済みの追加スライス 2 のコミットと公開である。
- [SDD ポリシー](../../README.md) と
  [検証ポリシー](../../validation.md#validation-by-changed-surface) に従う。
- 承認、委譲、独立レビュー、検証、証跡、PR 統合の規則を保持する。
  横断的な指摘が解消されるまで修正と独立レビューを反復する。

## 現在の状態

- ライフサイクル状態: SLICE_APPROVED
- 次の判断: 追加スライス 2 のコミットと PR 公開。
- 追加計画の独立レビューは指摘なしの Ready。計画識別子は
  `7c1e3e4b1d3b1ffdb3825f34b8b51e2dfa5372ce8848cc1b7376b2fabc56aa09`。
- スライス 1 の公開先は [PR #368](https://github.com/kittybbit/vscode-ajsbutler/pull/368)、
  対象先端は `75b4ceef2015d75d03360611593e2db8ce1860c2`。
  Main による必須チェック確認は成功し、Feature Exit は Close だった。
  終了の人による承認前に制約整理の要求が追加されたため再計画する。
- 判定の証拠: 独立レビューは指摘なしの Ready。計画識別子は
  `079299012a1cef3025d1377a1bc702680960c2acf08111ad2c8473845d130cd8`。
- 実装の横断再レビュー 2 件は指摘なしの Ready。パッチ識別子は
  `5a7dddaa2f15caa3a9a0b497958da4478158da7f44ab7982d32aeb87dcfbe7c4`。
- 計画コミット: `bfbf22e36f1bcb4efbdb3bcc496ab4bfba87b082`。
- 比較基準: `main` の `35d8db500bb34931db68a5e4bf2fe275a7515689`。

## 人による承認

- 状態: Approved（ユーザーのレビュー優先方針による）
- 承認時点: 現在の会話で作業を許可
- 承認範囲: レビュー済み日本語化スライス
- 承認済みパス: 以下の正確なパス
- 追加スライス 2 は現在のユーザー要求と指摘なしの独立計画レビューにより、
  記載の正確なパスについて承認済みとする。

[人による承認](../../README.md#human-approval) に従う。
今回のレビュー優先・Feature Close 時の承認集約という人の指示を、
Main がゲート記録に適用する。

## 実装スライス

### スライス 1. 文書と役割定義の整合した日本語化

- ライフサイクル状態: SLICE_COMMITTED
- 価値: 同一の日本語用語と役割規則を参照できる状態にし、
  モデル選択を実行時の設定に委ねる。文書と役割定義の相互参照が多いため、
  一つの統合スライスとして実装する。
- 受入条件: 仕様の対象文書、役割定義、スキルの日本語化が完了し、
  既存の機械識別子、承認事実、参照先および SDD 運用上の契約を保持する。
- 設計:
  - `AGENTS.md` はリポジトリ制約と Main の委譲判断を担い、
    詳細な運用規則は `docs/specs/README.md`、検証、証跡、役割定義の
    既存の所有者に置く。入口文書は正しい参照先を示す。
  - GitHub Spec Kit の仕様、明確化、計画、タスク、実装、整合確認の
    推奨手順を既存の SDD 工程に対応付ける。プロジェクトの承認と独立レビュー、
    PR 統合および証跡ゲートを維持する。
  - 7 役割の TOML から `model` と `model_reasoning_effort` を削除する。
    OpenAI の仕様に従い、明示的な起動指定、エージェント共通既定値、
    親セッションからの解決を使用する。モデル固定が前提の SDD 文言と
    リリーススキルの起動文も修正する。
  - 役割 TOML の `sandbox_mode` を削除し、実際のセッション設定に従う。
    全役割の編集可能範囲、読み取り専用レビューの禁止事項を指示に明記する。
    プロジェクトの `.codex/config.toml`、実行環境の権限、承認条件は既存のまま。
    TOML の `name`、`description`、`developer_instructions` と、
    リリーススキルの必須メタデータ、YAML キーは保持する。
  - 説明と手順を日本語化し、Gherkin の文法キーワード、契約 ID、
    コマンド・オプション・パス、識別子、過去の承認記録の事実と値を保持する。
    現行ルールと機械的に参照する記録項目は同一の用語で対応付ける。
  - 既存の見出しとリンクの台帳を実装前の証跡とする。翻訳で変化した
    旧アンカーは GitHub Markdown の明示的な互換アンカーで保持する。
    同一アンカーが見出しから生成される場合は重複させない。
    テンプレートの展開用プレースホルダーは保持し、
    展開後の題名に依存するアンカーを固定値として埋め込まない。
    ID の明示が必要な文書でのみ Markdown lint の HTML 許可を最小化し、
    既存アンカー、全内部リンク、外部から参照する既知の断片を検証する。
- 実装と検証を許可する予定のパスは以下の 51 既存ファイルと機能記録である。
  - `.agent.md`
  - `.agents/skills/release-extension/SKILL.md`
  - `.agents/skills/release-extension/agents/openai.yaml`
  - `.codex/agents/approval-committer.toml`
  - `.codex/agents/feature-author.toml`
  - `.codex/agents/feature-closer.toml`
  - `.codex/agents/implementation-reviewer.toml`
  - `.codex/agents/implementer.toml`
  - `.codex/agents/plan-reviewer.toml`
  - `.codex/agents/planner.toml`
  - `.github/ISSUE_TEMPLATE/pull_request_template.md`
  - `.github/copilot-instructions.md`
  - `AGENTS.md`
  - `CONTRIBUTING.md`
  - `docs/requirements/cross-cutting/README.md`
  - `docs/requirements/cross-cutting/telemetry.md`
  - `docs/requirements/domain-rules/README.md`
  - `docs/requirements/domain-rules/generate-ajs-commands.md`
  - `docs/requirements/domain-rules/interpret-jp1-parameters.md`
  - `docs/requirements/domain-rules/jp1-diagnostic-parameter-rules.md`
  - `docs/requirements/domain-rules/normalize-ajs-document.md`
  - `docs/requirements/use-cases/README.md`
  - `docs/requirements/use-cases/_template.md`
  - `docs/requirements/use-cases/uc-build-flow-graph.md`
  - `docs/requirements/use-cases/uc-build-semantic-diff.md`
  - `docs/requirements/use-cases/uc-compare-ajs-definitions.md`
  - `docs/requirements/use-cases/uc-diagnose-ajs-definition.md`
  - `docs/requirements/use-cases/uc-explore-flow-graph.md`
  - `docs/requirements/use-cases/uc-export-unit-list-csv.md`
  - `docs/requirements/use-cases/uc-import-ajs-definition-via-webapi.md`
  - `docs/requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md`
  - `docs/requirements/use-cases/uc-present-semantic-diff-report.md`
  - `docs/requirements/use-cases/uc-show-parameter-hover.md`
  - `docs/requirements/use-cases/uc-show-unit-definition.md`
  - `docs/requirements/use-cases/uc-view-unit-list.md`
  - `docs/specs/README.md`
  - `docs/specs/architecture.md`
  - `docs/specs/context-map.md`
  - `docs/specs/evidence.md`
  - `docs/specs/features/_templates/ADR.template.md`
  - `docs/specs/features/_templates/SPECS.template.md`
  - `docs/specs/features/_templates/TASKS.template.md`
  - `docs/specs/features/_templates/TRACEABILITY.template.md`
  - `docs/specs/features/import-definition-via-webapi/SPECS.md`
  - `docs/specs/features/import-definition-via-webapi/TASKS.md`
  - `docs/specs/features/import-definition-via-webapi/TRACEABILITY.md`
  - `docs/specs/features/import-definition-via-webapi/openapi/README.md`
  - `docs/specs/glossary.md`
  - `docs/specs/roadmap.md`
  - `docs/specs/validation.md`
  - `docs/specs/vision.md`

  - `docs/specs/features/sdd-japanese-localization/SPECS.md`
  - `docs/specs/features/sdd-japanese-localization/TASKS.md`
  - `docs/specs/features/sdd-japanese-localization/TRACEABILITY.md`

- 範囲: 製品コード、テスト、生成・原典 OpenAPI、ロックファイル、
  英語利用者向け README、既存 CHANGELOG、CI 設定は対象外とする。
  保護ディレクトリの編集は承認済み範囲と現在の実行環境の許可に従う。
- 検証:
  - 変更された Markdown の全パスを列挙して Markdown lint と Qlty の
    対象文書の整形確認を実行する。相対リンク、既存アンカーと参照元、
    設定・識別子・履歴記録の保持を機械的に比較し、差分を確認する。
  - 7 TOML を構文解析し、必須項目・役割名の一致、固定モデル/推論設定と
    役割サンドボックス指定の削除、読み取り専用規則を確認する。
    リリーススキルの YAML と Markdown フロントマターを構文解析し、
    必須キーとスキル名・起動条件・実行指示の整合を検証する。
  - 横断レビューでは受付、計画、再計画、実装、決定的な修正、独立レビュー、
    人による承認、各コミット、PR 公開・統合、Feature Exit、
    証跡再利用とリリースの既存シナリオを比較する。公式資料と異なる
    リポジトリ固有の判断を記録し、翻訳による権限拡張を排除する。
  - 文書・エージェント指示の変更面に対応する検証を行う。製品と実際の
    テスト条件の変更を伴わないため、ローカルで製品ビルドや製品テストを
    重ねて実行する必要はない。非 Markdown の役割 TOML とスキル YAML、
    `AGENTS.md` 等を含むため既存 Verify の文書専用条件は満たさない。
    GitHub 上の必要チェック、CodeQL、Qlty Cloud と実際の規則に従う。
    指摘の再発がないことを修正版で独立確認し、証跡の同一性を記録する。

#### Solution Shape と実装結果

- SDD の委譲、承認、状態、役割手順、検証、証跡の意味的な責務を既存の各文書に保持した。
  OpenAI の公式設定仕様に従い、固定モデル・推論・役割別サンドボックスを削除し、
  読み取り専用の役割規則と実行権限の境界を維持した。
- 権限、依存方向、構造、製品契約、新しい抽象化に変更はない。
  外部指針とリポジトリ固有ゲートとの対応は SDD ポリシーに記録した。
- 51 件の承認済み既存文書を更新した。製品コード・テスト・生成物・外部 OpenAPI・CI・ロックファイルへの変更はない。
- 承認済みの 51 文書と機能記録 3 件の内容識別情報および対象検証の参照先は
  `/tmp/ajs-japanese-impl/manifest.json` に記録する。
- 本番利用への準備状況: 製品契約・実行条件への変更はなく、ローカル製品ビルドと製品テストは
  Not Applicable。非文書専用扱いとなるため GitHub の実際の必須検査・Cloud ゲートは PR で確認する。
- リスク: 翻訳による契約・役割規則の意味のずれ、旧アンカーの到達性、設定キーの変更。
  旧見出し・コードリテラル・相対リンクとの機械比較、構文解析、代表的な運用経路の確認を実施する。
  パッチ全体の意味的な判定は独立実装レビューに委ねる。

#### 検証の索引

- 検証結果の記録: `/tmp/ajs-japanese-impl/manifest.json` と同ディレクトリの検査出力。
- Pass: 対象 Markdown の qlty 整形、Markdown lint、旧アンカーと相対リンクの照合、
  7 TOML の構文・必須キー、リリース YAML とフロントマター、固定設定の削除、
  Gherkin のキーワード順序・識別子、`git diff --check`、変更範囲。
- Not Applicable: ローカル製品ビルド・テスト・製品全体の qlty 基点最終比較。
  製品コード、分析入力、qlty 設定、依存関係、製品ビルド・テスト実行条件の変更がない。
- Pass: 独立実装レビュー 2 件で指摘なしの Ready を取得し、
  人のレビュー優先方針による完了承認後にコミット・公開した。
  PR #368 の `75b4ceef2015d75d03360611593e2db8ce1860c2` で
  全必須チェックが成功し、Feature Exit は Close だった。
  終了承認前の追加要求によりスライス 2 を再計画している。

## 追加スライス 2. ユースケース制約の横断整理

- ライフサイクル状態: SLICE_APPROVED
- 比較基準: `75b4ceef2015d75d03360611593e2db8ce1860c2`。
- 価値と受入条件: 仕様の「ユースケースの制約整理」に従う。
  スライス 1 の既存結果は保持し、追加変更を独立レビューする。
- Solution Shape: 文書の正規所有者と参照関係を整理する文書変更である。
  既存の各ユースケースの動作契約やアーキテクチャ契約を根拠とする。
  各箇条書きは独立した一つの条件・要求・禁止を表す。
  条件から結果までが一つの述語となる場合は一文にまとめる。
  属性の列挙、順序、例外条件を分割して意味を変えない。
- 横断レビューで確認した修正対象と所有者:
  - 検索の共通照合、結果順、セッションの正規所有者は
    `uc-navigate-between-unit-list-and-flow-graph.md` とする。
    `uc-explore-flow-graph.md` では共通規則を参照し、
    Flow 固有の強調、祖先展開、範囲外・グラフ対象外の結果の扱いを維持する。
    Unified の共通カーソルと単独パネルの独立セッションを明示する。
    結果順・中央配置・検索編集中の範囲維持の重複も整理する。
  - グラフ構築の構造、配置制約、影響範囲と表示幾何の責務は
    `uc-build-flow-graph.md#responsibility-boundary` と規則を正規とする。
    探索側に固有の配置方向・優先規則、描画境界とビューポート操作を保持する。
  - `uc-build-semantic-diff.md` は識別照合、同名ジョブグループのパスと
    種別による完全一致、重複キーの曖昧性、変更したフィンガープリントの
    追加・削除を正規とする。同名異パス同士が直接一致するとの誤読を解消する。
    比較結果の再利用と再比較禁止は構築側の契約に集約し、
    レポート側には描画、固定要約の利用、出力モードと操作固有の規則を残す。
  - 比較成功時に Explorer を既定で開く規則は
    `uc-compare-ajs-definitions.md` に置く。
    `uc-present-semantic-diff-report.md` は明示的な Output により選択した
    レポートを表示し、表示済み Markdown のコピーを明示操作で行う順序を規定する。
    JSON の別扱い、保存やキャンセルの規則を保持する。
  - CSV の入力・エスケープ・列順と書き込み責務は
    `uc-export-unit-list-csv.md` に置く。List 側の行・フィールドが
    利用可能な投影契約、列プロファイル、表示・フォーカス規則を保持し、
    CSV に関する重複は参照にする。
  - List の「解析と正規化は Application の境界内」という文言は
    Application が正規化済みデータを返すパーサーポートを利用するという
    現行アーキテクチャと整合させる。
    CSV・定義・Flow・診断・WebAPI の共通正規化/ホスト非依存契約は
    ドメイン規則とアーキテクチャを参照し、各機能の固有の入力・出力制約を保持する。
  - 診断は構文メッセージ、診断位置と VS Code 変換の固有契約を保持する。
    診断・一覧における JP1 パラメーターの意味は既存ドメイン規則を参照する。
    ホバーは構文説明、ローカライズ、実効値や診断判断を返さない境界を保持する。
    定義表示は同一ユニット内容と共通コマンド生成規則を保持する。
  - 比較、レポート、WebAPI インポートの固有成果・失敗・権限・ベータ規則を
    維持する。共通テレメトリーの禁止と成功イベントの条件は
    `cross-cutting/telemetry.md` の正規規則を参照する。
    ログ禁止や個別のプライバシー制約は適用範囲が異なる場合に保持する。
  - README とテンプレートに前述の正規所有者、原子的な箇条書き、重複と
    矛盾の横断確認を簡潔に記録する。
- 既存のコード・テストの根拠は次を使用する。
  `useViewerSearch.ts` と `unifiedViewerIntegration.test.tsx`、
  `tableShellIntegration.test.ts` の単独検索セッション、
  `compareSemanticDiff.test.ts` と `semanticDiffStructuralRules.test.ts` の
  パスキー・フィンガープリント、
  `semanticDiffCommand.test.ts` の既定 Explorer、
  `semanticDiffExplorerReportAction.test.ts` と
  `semanticDiffReportDocument.test.ts` の出力・表示・明示操作、
  `buildExpandedFlowGraphUseCase.test.ts` と `exportUnitListCsv.test.ts`。
  検証中に現行挙動と規則の真正な相違が判明した場合は
  Main に判断を戻す。
- 正確な追加編集範囲:
  - `docs/requirements/use-cases/uc-build-flow-graph.md`
  - `docs/requirements/use-cases/uc-build-semantic-diff.md`
  - `docs/requirements/use-cases/uc-compare-ajs-definitions.md`
  - `docs/requirements/use-cases/uc-diagnose-ajs-definition.md`
  - `docs/requirements/use-cases/uc-explore-flow-graph.md`
  - `docs/requirements/use-cases/uc-export-unit-list-csv.md`
  - `docs/requirements/use-cases/uc-import-ajs-definition-via-webapi.md`
  - `docs/requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md`
  - `docs/requirements/use-cases/uc-present-semantic-diff-report.md`
  - `docs/requirements/use-cases/uc-show-parameter-hover.md`
  - `docs/requirements/use-cases/uc-show-unit-definition.md`
  - `docs/requirements/use-cases/uc-view-unit-list.md`
  - `docs/requirements/use-cases/README.md`
  - `docs/requirements/use-cases/_template.md`
  - `docs/specs/features/sdd-japanese-localization/SPECS.md`
  - `docs/specs/features/sdd-japanese-localization/TASKS.md`
  - `docs/specs/features/sdd-japanese-localization/TRACEABILITY.md`

- 検証: 全対象文書の Markdown lint、対象文書の qlty 整形、
  既存のアンカーと参照先の検査、差分と箇条書き単位の旧制約からの
  対応記録を確認する。43 文書の先行日本語化証跡は対応する入力に再利用する。
  製品テストの実行条件、コード、テストを変更しない文書整理のため、
  ローカル製品テストの再実行は不要。
  独立レビューで制約の意味保持、参照正規化、矛盾解消、原子的述語を確認する。
  本追加範囲の指摘が解消されるまで反復する。
- ゲート: 再計画を先行ブランチにコミットして公開し、
  PR #368 の現行先端で必要な CI と Cloud ゲートが成功したことを確認する。
  先行 HEAD から `codex/sdd-usecase-rules` を作成し、スライス 2 を実装する。
  2 層目の PR は先行ブランチを対象とし、公式 `gh stack link` で連結する。
  旧 Feature Exit の Close は追加範囲によって失効する。
  全層のレビューと必須チェックの確認後に Feature Exit を再実施する。
  終了承認は新しい全範囲を対象とする。

### 追加スライス 2 の実装と検証

- 先行 PR #368 の必須 CI・Cloud ゲートが成功した先端
  `2fa1ff6b49ffae36f40ac6de701b4c1e95f7c592` から実装した。
- 正規所有者の参照整理、独立した規則の分割、受入時の注記の重複解消を全 12 ユースケースに実施した。
- 旧規則 220 項目（規則 189 件、利用するドメイン規則 ID 31 件）と、
  関連する受入注記 29 件・責務境界表 3 行の対応は
  `/tmp/ajs-uc-rules-impl/final-mapping.json` に記録した。
- Solution Shape: 製品実装の所有者・責務・契約・依存関係は既存のまま。
  文書の正規所有者と参照だけを既存アーキテクチャに整合させた。
  同名ジョブグループの完全一致、Explorer の既定表示と明示 Output の順序、
  単独パネルと Unified の検索セッションを既存コードとテストで確認した。
- 検証の索引: `/tmp/ajs-uc-rules-impl/manifest.json`。
  Pass は Markdown lint、対象 qlty 整形、旧アンカー・内部リンク、Gherkin と規則 ID、
  旧規則対応、差分・承認パスである。
- Not Applicable: 製品のコード・テスト・実行条件の変更がないためローカル製品テストと全体 qlty 比較。
- 準備状況: 独立再レビューは指摘なしの Ready。
  パッチ識別子は `43598aabaf0c752aead96abe0957d212146daf2055900f0bce210e3c966d6ab2`。
  後続 PR の必須チェックを確認する。
  残るリスクは制約の意味・参照先・原子的な単位に関する文書上の見落としであり、独立レビューで確認する。

## PR と Feature Exit

- 先行層は既存 PR #368 の `codex/sdd-japanese-localization` から
  `main` を対象とする。2 層目は `codex/sdd-usecase-rules` から
  `codex/sdd-japanese-localization` を対象とする。
  計画コミット、各実装コミット、PR の URL と基点・先端の識別子、
  ネイティブスタックの連結と各必須チェックの結果を記録する。
- 恒久文書への反映先はスライスで日本語化する既存の所有者である。
  機能完了時の別の恒久文書変更は必要な範囲を再確認する。
- Closure Approval 後に今回の機能ディレクトリの
  `SPECS.md`、`TASKS.md`、`TRACEABILITY.md` の正確な 3 パスを削除する。
  完了の証跡を PR に保存し、統合の承認と既存の必須チェックに従う。
