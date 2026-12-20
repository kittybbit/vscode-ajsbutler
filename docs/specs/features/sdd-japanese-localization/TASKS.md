# 機能タスク：SDD 文書とエージェント設定の日本語化

## エージェントへの要点

- 目的は [仕様](SPECS.md) に記載した日本語化、固定モデル指定の削除、
  公式ガイドとの整合である。
- 現在の作業は追加スライス 3 の公開と必須チェックの確認である。
- [SDD ポリシー](../../README.md) と
  [検証ポリシー](../../validation.md#validation-by-changed-surface) に従う。
- 承認、委譲、独立レビュー、検証、証跡、PR 統合の規則を保持する。
  横断的な指摘が解消されるまで修正と独立レビューを反復する。

## 現在の状態

- ライフサイクル状態: SLICE_COMMITTED
- 次の判断: 追加スライス 3 の PR 公開と必須チェックの確認。
- 独立実装レビューは指摘なしの Ready。レビュー済みパッチ識別子は
  `34e3ec098f267007f1deb66f04a633257931b695d57eab0a8bc4e6b51a3ecef3`。
  ユーザーのレビュー優先方針による完了承認を適用する。
- 追加スライス 3 の独立計画レビューは指摘なしの Ready。計画識別子は
  `9d964d3958cd8942bbab9c465778facb1eb7d9bee2487bbd272a7de17274fc21`。
  証跡: `/private/tmp/ajs-sdd-alignment-plan.ut07sls8/manifest.json`。
- 追加スライス 2 は SLICE_COMMITTED。公開先は
  [PR #369](https://github.com/kittybbit/vscode-ajsbutler/pull/369)、
  先端は `ec8c9704989dcdde4e9c919a6862c0be99e89e07`。
- 追加スライス 3 の計画基点は同先端。先行の終了判定は追加要求により失効する。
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
- 追加スライス 3 は現在のユーザー要求と指摘なしの独立計画レビューにより、
  同スライス記載の正確な範囲について承認済みとする。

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

- ライフサイクル状態: SLICE_COMMITTED
- 実装コミット: `ec8c9704989dcdde4e9c919a6862c0be99e89e07`。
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
  PR #369 の必須チェック・Cloud の現行先端結果は Main が確認する。
  残るリスクは制約の意味・参照先・原子的な単位に関する文書上の見落としであり、独立レビューで確認する。

## 追加スライス 3. 検証ポリシーを正規契約とする横断整合

- ライフサイクル状態: SLICE_COMMITTED。
- 価値: エージェントと運用文書の指示を新しい検証契約に揃え、
  不必要な検証や独立レビューの反復と、必要な検証の見落としを防ぐ。
- 受入条件: 新しい [検証ポリシー](../../validation.md) と他の SDD 文書・
  スキル・役割定義の矛盾、重複、粒度・流れ・記法の不整合を横断レビューし解消する。
  現行の承認境界、製品契約、既存証跡、機械識別子とリンクの到達性を保持する。
- 起点: ユーザーが供給した `docs/specs/validation.md` 差分と、
  明示承認済みの Main による lint 修正。本スライスに含める。
  同ファイルの内容を正規契約として扱い、implementer による追加編集は許可しない。
- Solution Shape: 文書の責務は既存通り維持する。
  検証の対象・手法・実行・合否・修正・品質・レビュー基準は validation.md、
  状態・承認・スタックは README、識別・証跡再利用は evidence.md、
  設計と依存関係は architecture.md、リポジトリ制約と役割委譲は AGENTS.md、
  役割固有の権限と出力は役割定義に置く。
  重複する説明は正規参照に置換し、各文書には固有の判断だけを残す。
- 横断レビューの着眼点:
  - AGENTS.md の「非自明な変更では関連するテストを追加または更新する」と
    新 validation の変更影響・未検証の契約・必要十分性の条件を揃える。
    アーキテクチャ境界・ホスト検査の意味と例外ゼロの契約は保持する。
  - architecture.md の qlty 指摘の判断は、新規・悪化の決定的な品質契約と
    意味的な設計判断を区別する。証跡の範囲・再利用は evidence.md、
    合否条件は validation.md の所有とする。
  - README、evidence.md、テンプレート、PR テンプレート、役割定義を照合し、
    検証対象外の文書変更に全体製品ビルド・qlty を強制せず、GitHub の必須ゲートを保持する。
    修正ループ、レビューの追加条件、Feature Exit の再検証と状態・承認を整合させる。
  - テスト計画は手法、階層、対象と実行範囲を明示し、実行結果の合否をモデルが再判定しない。
    CONTRIBUTING のローカル UI と非 UI の CI、ホスト検査、ビジュアルスポット検証を照合する。
  - 入口と役割説明の参照先を検証する。リリーススキルは SDD 対象外の固有工程を保持し、
    SDD や品質に言及する場合のみ正規契約との矛盾を解消する。
  - 文体は正規検証文書に合わせ、適切な日本語の見出し、短い単位の箇条書き、
    比較に適した表、規則の正規参照を使用する。識別子や実際の履歴は保持する。
- 範囲: スライス 1 に列挙した正確な 51 既存パスと機能記録 3 パスを
  すべて横断レビューする。編集可能なのは同一覧のうち検証・SDD 運用に関する
  記述または記法に実際の不整合があるパスに限る。
  validation.md は上述のユーザー供給済み差分のみ。
  ユースケース、ドメイン・横断要件、WebAPI 機能文書の製品契約や既存承認・証跡は変更しない。
  編集不要な文書もレビュー結果を記録する。新しいファイル、製品コード、テスト、
  実行コマンド・CI 設定、原典 OpenAPI、プロジェクト設定は対象外とする。
  TOML・YAML での役割や起動条件の意味的な変更、正規契約自体の変更、
  未承認パスが必要な場合は Main に戻す。
- 検証: 新 validation の SDD ポリシー・エージェント指示・PR 運用文書の
  変更面の検証を適用する。
  - 全変更 Markdown を明示列挙して lint を実行する。変更 TOML・YAML と
    SKILL のフロントマターを構文解析し、必須キー・名前・機械識別子を比較する。
    相対リンク・アンカー・文書構造と、旧アンカーへの参照を検証する。
  - 静的運用シナリオは受付・計画・承認、実装と決定的な修正・再計画、
    テスト階層と合否、文書のみ対製品変更の検証、二人目のレビューの条件、
    Ready と Missing/Failed、証跡の鮮度、公開後修正とスタックの
    保留・部分完了・完了、Feature Exit とマージ承認を含む。
    具体的な対応表・パスを記録して独立レビューする。
  - `rtk git diff --check` と承認パス・差分の照合を行う。
    製品契約、分析入力・設定、実行条件を変更しないため、ローカルの製品テスト、
    ビルド、全体 qlty 比較・集約検査は Not Applicable とする。
    現行 GitHub 必須チェック、CodeQL、Qlty Cloud とスタック規則を独立して遵守する。
  - 変更文書、各検査のコマンド・終了状態・証跡、旧記録との対応と最終内容識別情報を残す。
    横断独立レビューで指摘なしになるまで修正ループを適用する。
- 承認: 独立計画レビュー Ready 後、Main がユーザーのレビュー優先指示に従い
  正確な実装範囲のゲートを記録する。既存の指示により人による最終承認は
  Feature Close に集約する。個別コミット・PR の追加人承認は不要。
- リスク: 文書の簡略化による必須条件・役割権限の意図しない消失、過去の証跡の
  改変、参照切れ。正規所有者との比較と静的シナリオ、独立レビューで抑制する。

### 追加スライス 3 の実装・検証

- 計画コミット `9674c0059c074051e070b8e6d73ff6776e0fd52f` に基づき実装した。
- ユーザー提供の検証ポリシーと Main の承認済み lint 修正をそのまま保持した。
  51 既存パスと機能記録 3 パスの状態を横断確認し、実際に不整合のある箇所を更新した。
- Solution Shape: 検証の正規契約を validation.md に集約する。アーキテクチャと承認・状態・スタック、
  証跡、役割固有の責務は既存の所有者に維持した。製品契約の変更はない。
- テスト計画: 製品の動作・実行条件を変更しない文書整理である。
  製品テストは対象外とし、文書・設定の検証と代表的な静的運用シナリオを対象とする。
- 検証: 全変更 Markdown の lint、役割 TOML とリリーススキルの構文、人が読む指示と
  機械識別子、旧アンカー・相対リンク、静的運用シナリオ、差分および承認範囲を確認した。
  結果・パス別確認記録は `/tmp/ajs-sdd-alignment-impl/manifest.json` を参照する。
- 準備状況: 独立実装レビューは指摘なしの Ready。
  役割権限、承認境界、必須検査の意味の保持を確認した。
  後続 PR の正確な先端の必須チェックを確認する。
- PR #371 の先端 `73328a0fc702117dc020ebf1b23abcd86bfac595` で
  Qlty の書式検査のみ失敗したため、2文書の表の書式を修正した。
  内容の不変と対象書式検査・Markdown lint の成功を確認した。
  証跡: `/tmp/ajs-sdd-alignment-impl/ci-correction/manifest.json`。
  独立再レビュー対象の全パッチ識別子は
  `4c27b725aeb7c17a1adcf945d32c47161194c01c6fd6b806b65ed4b287fff2a2`。
  再レビュー指摘の状態記録は Main が同コミットで修正する。

## PR と Feature Exit

- 先行層は既存 PR #368 の `codex/sdd-japanese-localization` から
  `main` を対象とする。2 層目は `codex/sdd-usecase-rules` から
  `codex/sdd-japanese-localization` を対象とする。
  3 層目は現在の `codex/sdd-validation-alignment` から
  `codex/sdd-usecase-rules` を対象とする。
  2 層目の正確な現行先端の必須 GitHub・Cloud ゲート成功を確認して進め、
  3 層目の PR を作成し `gh stack link` で既存スタックに連結する。
  先行 2 層のコミット・レビューを保持し、全 3 層の完成後に再度 Feature Exit を行う。
  計画コミット、各実装コミット、PR の URL と基点・先端の識別子、
  ネイティブスタックの連結と各必須チェックの結果を記録する。
- 恒久文書への反映先はスライスで日本語化する既存の所有者である。
  機能完了時の別の恒久文書変更は必要な範囲を再確認する。
- Closure Approval 後に今回の機能ディレクトリの
  `SPECS.md`、`TASKS.md`、`TRACEABILITY.md` の正確な 3 パスを削除する。
  完了の証跡を PR に保存し、統合の承認と既存の必須チェックに従う。
