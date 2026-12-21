# 機能タスク：詳細検索

## エージェントへの要点

- [仕様](SPECS.md) の AS-1～AS-5 を Unified Viewer に提供する。
- 追加のスライス5には [検証ポリシー](../../validation.md) を適用する。
- 既存の基本検索、単独ビューワー、プライバシー、VS Code 1.75 の契約を保持する。

## 現在の状態

- ライフサイクル状態：SLICE_COMMITTED（スライス5）。
- 次の判断：層5の PR を公開し、現行先端の必須ゲートを確認する。
- スライス5の独立再レビューは指摘なしの Ready。
  レビュー済みパッチ：`171bf776681ff8e1a50b13293e0014832f62c4a737fb415367ad665fc93f7c9f`。
  ユーザーのレビュー優先方針による完了承認を適用する。
- 再計画の独立計画レビューは指摘なしの Ready。
  計画識別子：`5e2357cee7d911da2ef2498a3d14e79ad5bc4a60e0e45bb152647694937ecdae`。
  証跡：`/private/tmp/ajs-as5-workbench-replan.mmmaz775/manifest.json`。
- スライス5の独立実装レビューは Findings。基点 `2010a9064e15b65cbbd18e879ae39e4095eeafb2`、
  レビュー済みパッチ SHA-256 `9a5a389af3c24f6d507ae60973698d33459280cf0e38b48ecbf57aa5834b5812`。
  既存 workbench の2操作が旧ボタン名で閉じるためタイムアウトする P2 指摘に対応する。
  既存5製品・検証パスの未コミット実装差分と
  [修正前証跡](/private/tmp/ajs-as5-evidence/manifest.md) を保持する。
  追加パス・検証範囲の承認後、修正と検証を完了した。
- 追加スライス5の独立計画レビューは指摘なしの Ready。
  計画識別子：`35df16b70932b51edc47656e37856e5cea331f92ebc416eb159bdbfa2b785864`。
  証跡：`/private/tmp/ajs-advanced-search-ui-plan.o6tow8y4/manifest.json`。
- スライス1～4は SLICE_COMMITTED。第4層 [PR #376](https://github.com/kittybbit/vscode-ajsbutler/pull/376)
  の先端 `462f221d16dd0aa067e01bcfda33eb6e50feadbd` を追加計画基点とする。
  Main が再計画公開後の層4先端 `2010a9064e15b65cbbd18e879ae39e4095eeafb2` の
  全6必須検査成功を確認した。
- 追加 UI 要求により旧 Feature Exit の Close は失効した。
  未承認の恒久反映差分は Main が別途保持している。新しい終了ゲートで再確認する。
- スライス4の独立実装レビューは指摘なしの Ready。
  レビュー済みパッチ：`57d49652e895ee0f8c4140a3be14a2bd80ea834126349f82efa95adc298cd467`。
  ユーザーのレビュー優先方針による完了承認を適用する。
- スライス3の独立再レビューは指摘なしの Ready。
  レビュー済みパッチ：`c088dfbda32cddf460d8707c09dfc489b3ea69e16825f1e8ea46811d03f36414`。
  ユーザーのレビュー優先方針による完了承認を適用する。
- スライス2の独立実装レビューは指摘なしの Ready。
  レビュー済みパッチ：`e25e8edc0523a77e9da1b789f3f38311f949ab70171dae9ab3648cb44306eb0a`。
  ユーザーのレビュー優先方針による完了承認を適用する。
- 残スライス2～4の独立計画レビューは指摘なしの Ready。計画識別子は
  `60c0bd06fe33b0387f7611c3cf7ceeacc41c1fcf41db553d806f0532e137c142`。
  証跡：`/private/tmp/ajs-advanced-search-jp-replan.5empp2st/manifest.json`。
- スライス1は SLICE_COMMITTED。旧 PR #366 は閉鎖済み。
- 現行先行層： [PR #372](https://github.com/kittybbit/vscode-ajsbutler/pull/372)、
  `codex/advanced-search-rebased`、先端 `4647d019846e995a410fac1efca3b19e13d2d772`。
- 上位先行層： [PR #373](https://github.com/kittybbit/vscode-ajsbutler/pull/373)、
  `codex/advanced-search-origins`、先端 `9e7db0b36e8447e9f36b8b8f5d4d83e782e7ad67`。
  Main がこの正確な先端の全6必須検査成功を確認した。
- 直前の先行層： [PR #375](https://github.com/kittybbit/vscode-ajsbutler/pull/375)、
  `codex/advanced-search-reuse`、先端 `efedba69cce0da73b2433c275007367a482b2015`。
  Main が正確な先端の全6必須検査成功を確認した。初回 Verify の外部接続失敗は同一先端で成功した。
- 現行比較基点：main `048a38acbea6fab452818333a4161aab37d51fc9`。
- Main による先端確認：Verify、CodeQL 両分析、Qlty check/fmt の全6必須チェック成功。
- 従来計画・完了証跡は上記先端の旧 TASKS と以下の履歴索引に保持する。

## 人による承認

- 状態：Approved（ユーザーのレビュー優先方針による）。
- 承認時点：現在の会話で作業を許可。
- 承認範囲：レビュー済みスライス2～5の従来の正確なパス・検証計画。
  スライス5の追加検証パスと Desktop stable・最低版1.75・Web の該当検証は、
  独立計画レビュー Ready 後に現在の会話で人が明示承認した。
  スライス4の着手は層3の現行先端の必須検査成功後に限る。
- ユーザーは新 SDD に適合する残スライスを、独立レビューで指摘が解消された後に進めることを指示した。
- Main は各スライスの独立計画レビュー後に正確なパス・承認来歴を記録する。
  独立実装レビュー Ready 後に個別のコミット・PR の追加人承認を要求しない。
  最終人承認は Feature Close に集約する。
- [承認契約](../../README.md#human-approval) に従う。
  各スライスには TASKS.md・TRACEABILITY.md の記録更新を含む。
  パーサー、生成物、設定、依存関係、CI、アーキテクチャ例外の変更は対象外。

## 標準スタック

<!-- markdownlint-disable MD013 MD060 -->

| 層  | ブランチ                        | PR 対象 | 基点・先端                 |
| --- | ------------------------------- | ------- | -------------------------- |
| 1   | `codex/advanced-search-rebased` | main    | PR #372、上記先端          |
| 2   | `codex/advanced-search-origins` | 層1     | PR #373、上記先端          |
| 3   | `codex/advanced-search-reuse`   | 層2     | PR #375、上記先端          |
| 4   | `codex/advanced-search-csv`     | 層3     | PR #376、上記先端          |
| 5   | `codex/advanced-search-ui`      | 層4     | 再計画後、実装済み、PR待ち |

<!-- markdownlint-enable MD013 MD060 -->

- 層4の先端の必須 GitHub・Cloud ゲートは確認済み。
  Main が今回の再計画の承認後に層5の計画コミットを確定し、承認済み実装を再開する。
  各層を `gh stack link` で連結し基点・先端・PR URL・ゲートを記録する。
- 各スライスは既存チェックアウトで検証する。変更 Markdown の lint、リンク・構造、承認パスと
  `rtk git diff --check`、製品コード変更に対する
  [品質契約](../../validation.md#quality-contract) の基点・最終 SARIF 観測、
  最終 `rtk pnpm run qlty` を行う。
  同一条件の有効な証跡を再利用し、新規・悪化指摘を解消する。
- テストピラミッドに従い最も低い十分な階層で決定論的検証を行う。
  既存ケースを再利用し、追加は未検証の契約と固有リスクに限定する。
  合否はランナー・アサーションに従う。UI は主にローカル DOM・a11y、
  ビジュアルは必要な開発スポット検証のみで必須証跡・CI の対象外とする。
- 共通契約・ホスト・エントリー変更には Desktop stable・最低1.75と Web の非 UI ホスト検査・本番バンドルを適用する。
  スライス2～4は共通の viewer-search・Webview 経路を変更したため、
  現行 `rtk pnpm test`（非 UI、型、ビルド、アーキテクチャ、両ホスト）を最終実行する。
  スライス5は下記の影響範囲のローカル DOM/a11y と既存 packaged workbench 検証を適用する。
  既存ランナーを変更せず、ホスト間で同じUI契約の新規ケースを重複させない。
- 非決定的なハーネス中断時は同じ現行コマンドの完全な構成段階の成功を同一入力・設定・ツール・成果物で示す。
  失敗ログを保持し、意味的失敗・必須検査不足は修正ループを適用する。
  `Verify` の分類をローカル検証範囲の根拠としない。
- 変更境界・設計・検証戦略の新判断は Main に戻す。記録は
  [証跡契約](../../evidence.md#evidence-contract) と
  [修正ループ](../../validation.md#correction-loop-for-deterministic-failures) に従う。

<!-- markdownlint-disable MD033 -->

<a id="slice-1-field-and-compound-search"></a>

## スライス1. フィールド・複合検索（完了済み）

- AS-1。Application は三値条件・定義先行順・既存走査、Presentation はフォーム、処理世代、カーソル、焦点を担当する。
- 候補は最初の5,000走査ステップから最大64キー、1ターン128ステップまたは8ms、10秒、
  選択値16,384 UTF-16単位、20,000結果の制限を維持する。
- グループの自動 reveal は焦点要求を抑制し選択・範囲を維持する。明示ナビゲーションは従来通り。
- 旧承認パス（履歴。再編集許可ではない）：
  - `src/application/viewer-search/advancedSearchQuery.ts` （新規）
  - `src/application/viewer-search/searchAdvancedDefinitionUnits.ts` （新規）
  - `src/application/viewer-search/searchDefinitionUnits.ts`
  - `src/presentation/webview/editor/UnifiedViewerApp.tsx`
  - `src/presentation/webview/editor/UnifiedViewerLayout.tsx`
  - `src/presentation/webview/editor/shared/AdvancedSearchControls.tsx` （新規）
  - `src/presentation/webview/editor/shared/runAdvancedViewerSearch.ts` （新規）
  - `src/presentation/webview/editor/shared/useViewerSearch.ts`
  - `src/presentation/webview/editor/shared/headerSearchControlModel.ts`
  - `src/presentation/webview/editor/ajsTable/TableContents.tsx`
  - `src/presentation/webview/editor/shared/embeddedViewer.ts`
  - `src/presentation/webview/editor/ajsFlow/useFlowViewerController.ts`
  - `src/presentation/webview/editor/ajsFlow/flowInteractionController.ts`
  - `src/resource/i18n/message_en.ts`
  - `src/resource/i18n/message_ja.ts`
  - `src/test/suite/searchAdvancedDefinitionUnits.test.ts` （新規）
  - `src/test/suite/runAdvancedViewerSearch.test.ts` （新規）
  - `src/test/suite/unifiedViewerIntegration.test.tsx`
  - `src/test/support/unifiedViewerWorkbench.ts`

- 旧ローカル検証は同一入力の6構成段階で Pass、1,086ケース、1.75/Web と420px操作、アーキテクチャ、
  CSV・焦点回帰を検証した。4件の中断した集約実行は Failed のまま記録した。
- [先行品質・検証証跡](/private/tmp/ajs-advanced-search-slice1-host-matrix/manifest.md)、
  [焦点修正](/private/tmp/ajs-advanced-search-slice1-focus/manifest.md)、
  [初回検証](/private/tmp/ajs-advanced-search-slice1/manifest.md) を保持する。
- 前回の独立実装レビューと対象限定の二次レビューは Ready。
  最新リベースの現先端必須チェックは成功済み。変化のない契約の再検証は要求しない。
  当時の UI 統合テストは現行 `src/test/ui/unifiedViewerIntegration.test.tsx` に移動済み。

<a id="layer-1-verify-follow-up"></a>

### 層1 Verify の修正履歴

- 旧 PR #366 の異なる既存テストの2秒制限失敗と Node performance measure 蓄積を観測した。
  `src/test/suite/index.ts` のルート teardown で measure のみを消去した。
  既存のマーク、時計、observer、合否・teardown、測定を保持した。
- 旧1,086ケース・workbench・全品質検証は Pass、警告は1から0になった。
  ホストタイムアウトとの因果関係は未証明。
  [修正証跡](/private/tmp/ajs-advanced-search-slice1-verify-stabilization/manifest.md)
  と旧実装レビュー Ready を保持する。現行 PR #372 の必須ゲート成功で後続を再開する。
- 旧計画・パッチ・比較基点の識別子（履歴）：
  - `d971949a8f0bf68817a952386f2a000f7ac00c98`
  - `ce06c44cdb4d585cedb03981bad2555a35b1dd085b56f96d42323d9d864f50c8`
  - `4bac45e0aee32f64cbe74be4bdf35a03dbad81d1795ab7d949cad4e71509bf95`
  - `9bc7137c2eb728baa2159688b29370a6b622fce2`
  - `ba20df6540a4acf509534171aae01a861d8f327f`
  - `03af4ecfe8f46b46505d0a8a2b3816fc45d15c459fc6377df49cf7e75dbb0d8a`
  - `5c3859007b7aade2f5cb4b687d7f514df4c051c5`
  - `891a2ce8d24c1bd02765466d78faf09f6d9dc588`
  - `7c512f95d9722e08d2ab89279a36cd081f6b5634`
  - `4b0dd610a674c87e2408adca4d4c6e9be8bbf95d1ca5c6c5ed88ca532a824f94`
  - `8b0e5890f52d0858a998807df88ed370a6da488ad378d961b9e283535fe4e7f0`
  - `790348a45814f5e59ab301df68e3fb83467879ba1a07b200a1438136bf31b821`
  - `c8d446062e1999bbebea4acf70b3354d792dcead923c0000c9d717b77cc40fcb`
  - `b34ed3ef3672fa6633c764f99df7467b4c88ed28be1728bdb0e80ea1afcdd2f7`

## スライス2. 宣言有無・由来

- 状態：SLICE_COMMITTED。層1の正確な基点の必須ゲート通過を確認済み。
- 価値・受入：AS-2。適用する欠落、明示、既定、継承と未知・解釈不能を区別し、
  不適用・不正・重複値が否定値条件を満たさない。ローカライズした有効な演算子を提示する。
- Solution Shape：Domain `models/parameters` が純粋な `AdvancedSearchParameterFact` を所有する。
  `DEFAULTS.Flwc` と `resolveRootJobnetDefaultRawValue` を再利用する。
  2件の監視値判定を診断から共通パラメーターへ移し、診断の既存 export と raw/unquoted の
  意味・意味差分結果を保持する。厳密引用復号後に既存バイト長判定を使用する。
  Application の `AdvancedSearchQuery` は有限な解釈フィールド・演算子を追加する。
  単一の正常な保持 `ty` と DTO の一致を確認し、実際の解析木の親子関係を歩く。
  トップレベルから連続する明示 `g` が最初の `n` を証明し、連続 `n` のみ継承する。
  孤立・不確実は不明。正規化ルートフラグ・最寄りのキーは証明にならない。
  既存走査制限と三値を維持し、フォームは Application の能力情報を利用する。
- 検証対象・階層・手法：
  Domain の同値分割・境界値・決定表で適用性、空・裸・不正・重複、由来、否定を検証する。
  Application の既存テストで解析済み `g`/`n`・孤立・祖先型欠落・誤型・フォールバック、
  引用と双方のエスケープ、裸・空引用・保持不正・解析拒否、ルートと継承を検証する。
  既存診断・意味差分の回帰を再利用する。
  ローカル DOM のゴールデンケースはフィールド・演算子の選択と結果表示を検証し、
  解釈規則の組み合わせをUIで反復しない。共通契約のホスト検証は上記共通手順。
- 正確な実装・検証支援パス：
  - `src/domain/models/parameters/fileMonitoringParameterHelpers.ts` （新規）
  - `src/domain/models/parameters/advancedSearchParameterFacts.ts` （新規）
  - `src/domain/services/diagnostics/MonitoringWaitDiagnosticRules.ts`
  - `src/application/viewer-search/advancedSearchQuery.ts`
  - `src/application/viewer-search/searchAdvancedDefinitionUnits.ts`
  - `src/presentation/webview/editor/shared/AdvancedSearchControls.tsx`
  - `src/resource/i18n/message_en.ts`
  - `src/resource/i18n/message_ja.ts`
  - `src/test/suite/advancedSearchParameterFacts.test.ts` （新規）
  - `src/test/suite/searchAdvancedDefinitionUnits.test.ts`
  - `src/test/ui/unifiedViewerIntegration.test.tsx`

- 境界：`flwf`、`flwc`、`rg` のみ。表示一覧・診断の契約を保持し、恒久反映は終了時。
- リスク：不確実な型・祖先を誤って確定すること、共通判定変更で診断が変わること。

<a id="slice-2-implementation-evidence"></a>

### スライス2の実装証跡

- 上記の承認済み11パスと TASKS・TRACEABILITY のみを変更した。
  Domain の宣言・由来・有効値、共有判定、Application の明示型・解析親子経路による根拠確認、
  Presentation のローカライズした有限フィールド・演算子を実装した。
- 基点：`4647d019846e995a410fac1efca3b19e13d2d772`。
  製品差分 SHA-256：`c95631b4c9a9033ad3e7fdcf73fdbf37ef67719d5520d0f07c693e7e92c87693`。
  [証跡マニフェスト](/private/tmp/ajs-as2-evidence/manifest.md) に全入力・最終差分・検証ログを索引化した。
- 最終検証：対象限定15件、`rtk pnpm test`（Desktop stable 1,008件、最低1.75.0、
  Chromium Web、型・production build・アーキテクチャ）成功。
  UI は同じ成功済み準備成果物に `test:ui` の残り2段階を適用した。
  ローカル DOM/a11y 84件と既存 Desktop stable・最低版・Web workbench が成功。
- qlty 0.645.0 の全リポジトリ基点・最終公式 SARIF と品質集約を記録。
  check 1→1、smells 99→99、対応付けた指摘の悪化・新規なし。
  check の非ゼロは基点から不変の YAML 文書開始指摘。集約は成功。
- 初回検証の検索走査ステップ回帰を承認境界内で修正し、関連検査と最終非 UI 検証で成功した。
  同じ初回実行の既存 bootstrap の描画通知タイミング失敗は無変更の再実行で成功し、因果関係は未確定。
  初回 UI 準備中断を含む失敗証跡を保存した。
- 独立レビューは指摘なしの Ready。完了承認を適用し、現行 PR ゲートを確認する。
  既存診断・意味差分の動作、VS Code 1.75、JP1 の解釈可能範囲、プライバシー契約を検証対象とした。

## スライス3. 名前付き検索とセッション履歴

- 状態：SLICE_COMMITTED。層2の正確な現行先端の必須ゲート通過を確認済み。
- 価値・受入：AS-3。再開時の保存名、明示更新・削除、現定義での再評価、パネル内履歴。
  不正保存値、競合、重複、複数パネル、プライバシーを扱う。
- Solution Shape：Application は版付き保存レコード・共通検索検証・名前と条件の正規化を所有する。
  最大24件、JSON UTF-8 512 KiB。Bootstrap が VS Code workspace `Memento` を注入する。
  既存 Unified Viewer 経路の型付き有限 list/save/delete を使い、活性化ごとに一つの直列ストアで
  最新状態へのキュー順更新を行い、成功書込みのみ確認する。
  パネル・要求を対応付け、破棄済・旧応答・非 Unified を除外する。
  不明版・境界違反は適用せず入力未記録のエラーコードを通知する。
  Webview はメモリー履歴、重複除外、再利用状態を担当する。
  開くと更新し、成功確認済み集合を維持、条件順を変更せず正規化し、既存検索経路で呼出す。
- 検証対象・階層・手法：
  Application の境界値・同値分割で版、容量、重複、クエリー検証。
  ストアのコントラクト・状態遷移・ネガティブテストで workspace 注入、再生成時の永続値、
  同時更新順、失敗と再試行、他 workspace 分離を検証する。
  既存メッセージ・routing・wiring で Desktop/Web 共通の型・相関・境界拒否・データ隔離を検証する。
  ローカル DOM では保存・呼出し・削除・履歴クリア、再評価、失敗時表示と遅延応答を検証し、
  容量等の下位階層の網羅性を反復しない。
  再開の契約は workspace ストア再生成で証明し、ホスト固有の差がある場合のみ実ホストの固有境界を
  既存非UI検査で検証する。共通契約のホスト検証は上記共通手順。
- 正確な実装・検証支援パス：
  - `src/application/viewer-search/advancedSearchProfiles.ts` （新規）
  - `src/presentation/vscode/webview/advancedSearchProfileStore.ts` （新規）
  - `src/presentation/vscode/webview/viewerMessageRouting.ts`
  - `src/presentation/webview/viewerHostMessages.ts`
  - `src/presentation/webview/viewerRequestMessages.ts`
  - `src/bootstrap/extension/viewerWiring.ts`
  - `src/presentation/webview/editor/UnifiedViewerApp.tsx`
  - `src/presentation/webview/editor/shared/AdvancedSearchControls.tsx`
  - `src/presentation/webview/editor/shared/useAdvancedSearchProfiles.ts` （新規）
  - `src/presentation/webview/editor/shared/useViewerSearch.ts`
  - `src/resource/i18n/message_en.ts`
  - `src/resource/i18n/message_ja.ts`
  - `src/test/suite/advancedSearchProfiles.test.ts` （新規）
  - `src/test/suite/advancedSearchProfileStore.test.ts` （新規）
  - `src/test/suite/viewerHostMessages.test.ts`
  - `src/test/suite/viewerRequestMessages.test.ts`
  - `src/test/suite/viewerMessageRouting.test.ts`
  - `src/test/suite/viewerWiring.test.ts`
  - `src/test/ui/unifiedViewerIntegration.test.tsx`

- 境界：ワークスペースに限定した名前付き保存。同期・履歴の永続化・新テレメトリーなし。
- リスク：保存失敗・競合でのデータ損失、異なるパネルへの誤応答、機密情報の送出。

<a id="slice-3-implementation-evidence"></a>

### スライス3の実装証跡

- 承認済み19製品・検証パスと TASKS・TRACEABILITY を変更した。
  版付き保存レコード、型付き有限要求・応答、workspace `Memento` への活性化単位の直列更新と、
  Webview の成功済み20件履歴、名前付き保存・上書き・削除・呼出しを実装した。
- 基点：`9e7db0b36e8447e9f36b8b8f5d4d83e782e7ad67`。
  修正前製品差分 SHA-256：`0ad5fe316954df897c8cdd16b5fb6a12f96a207dcb7bac42faa0f9d0b03899f0`。
  [修正前証跡](/private/tmp/ajs-as3-evidence/manifest.md) に当時の全入力・結果・差分を索引化した。
- 初回 `rtk pnpm test`（Desktop stable 1,019件、最低1.75.0、
  Chromium Web、型・production build・アーキテクチャ）成功。workspace 隔離・直列更新と
  失敗時維持、相関識別・破棄済み排除、上限とプライバシー境界を決定論的に確認した。
- UI は同じ成功済み準備成果物に `test:ui` の残り2段階を適用した。
  ローカル DOM/a11y 85件、Desktop stable・最低版の既存 workbench が成功した。
  初回の既存2件タイムアウトは同一成果物の再試行で成功した。
  再試行の Web packaged 起動は外部stable取得接続が失敗したため、その段階だけ
  既存の正確な stable キャッシュを指定して成功した。集約2回の失敗証跡を保持した。
- qlty 0.645.0 の前スライス証跡を基点として再利用した。入力差分はゲートメタデータ2パスのみ。
  全リポジトリ最終公式 SARIF は check 1→1、smells 99→99。
  既存 `parseViewerRequest` の複雑度12→6、他指摘は同一で新規・悪化なし。
  集約成功。既存 YAML 指摘に起因する全体checkの非ゼロ結果を保持した。
- 独立再レビューは指摘なしの Ready。完了承認を適用し、現行 PR ゲートを確認する。
  保存対象は利用者が明示した workspace 内の名前と検索条件で、履歴はパネル内メモリー。

#### 独立レビュー指摘の修正

- P2 2件を承認済み範囲内で修正した。
  Memento が書込み拒否前にメモリーを更新しても、活性化単位の確認済みレコードに基づいて
  list/save/delete を処理し、成功時のみ確認済み状態を進める。
  Unicode小文字化により1,024単位を超える有効な検索条件は再実行可能な境界内の表記を保持し、
  正規化された評価値で履歴の同値を判定する。
- 修正後製品差分 SHA-256：
  `1962f30dcbca9f9e309a40ebd16981d24059948f2bdae296739a8f1014b8e3fd`。
  [修正証跡](/private/tmp/ajs-as3-repair-evidence/manifest.md) に正確な修正4パス、
  最終差分・入力・全検証を記録した。
- 対象限定24件、最終非 UI の `pnpm test` 全構成段階が成功した。
  Desktop stable 1,020件、最低1.75.0、Chromium Web、型・production build・アーキテクチャ。
  Web は既存の正確な stable キャッシュを使用した。
  影響する AS-3 ローカル DOM の既存ゴールデンを最終成果物で実行し1件成功。
  修正面と無関係な全 UI 反復を行わず、修正前検査の記録を維持した。
- 最終 qlty 集約と公式全体 SARIF 比較が成功し、新規・悪化指摘はない。
  同一分析パス集合の取得済み証跡と基点を再利用した。独立再レビューは Ready。

## スライス4. 現行結果の CSV

- 状態：SLICE_COMMITTED。層3の正確な現行先端の必須ゲート通過を確認済み。
- 価値・受入：AS-4。両モードから同一順序・形式で全一致結果を出力する。
  失効・保留・利用不能・0件は要求不可。通常の一覧出力はフィルターを含む表示仕様を維持する。
- Solution Shape：Application の `exportAdvancedSearchCsv` が不変の結果識別と型を固定レポートに投影する。
  `exportUnitListCsv` の既存引用・行番号・区切りを再利用し、任意の4 MiB事前計測を追加する。
  構築前に全セル、ヘッダー、二重引用、区切り、番号、LF の UTF-8 バイトを計測する。
  `TextEncoder.encodeInto` と上限以下の再利用バッファで残容量を基準に停止する。
  数式接頭辞も長い値を先に複製せず計測する。
  空白に続く場合も含め、名前・パスの `=+-@`、タブ、CR、LF をアポストロフィで無害化する。
  通常一覧のフォーマットは上限・接頭辞・保存検証を追加しない。
  Unified Viewer の明示 Save 時の版・世代確認から既存
  `createUnifiedViewerSaveRequest("csv", content)` を利用する。
  既存ホスト保存・ファイルシステム・成功テレメトリーを再利用する。
- 検証対象・階層・手法：
  Application ゴールデンケース・境界値で順序、引用、複数行、式接頭辞、多バイト長値、
  4 MiB 正確境界と1バイト超、構築前拒否を検証する。既存一覧CSVテストを保持する。
  ローカル DOM では両モードの同一保存ペイロード、列・ソートからの独立、失効・0件・送信前拒否、
  通常 Copy/Save の一致フィルター on/off と保存開始後の編集からの独立を検証する。
  既存メッセージ捕捉で SAVE を決定論的に評価し、実ホストで同じ一般 UI 操作を反復しない。
  共通契約のホスト検証は上記共通手順。
- 正確な実装・検証支援パス：
  - `src/application/unit-list/exportUnitListCsv.ts`
  - `src/application/viewer-search/exportAdvancedSearchCsv.ts` （新規）
  - `src/application/viewer-search/searchAdvancedDefinitionUnits.ts`
  - `src/presentation/webview/editor/UnifiedViewerApp.tsx`
  - `src/presentation/webview/editor/shared/AdvancedSearchControls.tsx`
  - `src/presentation/webview/editor/shared/useViewerSearch.ts`
  - `src/resource/i18n/message_en.ts`
  - `src/resource/i18n/message_ja.ts`
  - `src/test/suite/exportUnitListCsv.test.ts`
  - `src/test/suite/exportAdvancedSearchCsv.test.ts` （新規）
  - `src/test/ui/unifiedViewerIntegration.test.tsx`

- 境界：既存のホスト保存と CSV フォーマッターを使用する結果保存のみ。
- リスク：UTF-8/引用の過少計測、古い結果の保存、通常 CSV の意図しない変更。

<a id="slice-4-implementation-evidence"></a>

### スライス4の実装証跡

- 承認済み11製品・検証パスと TASKS・TRACEABILITY を変更した。
  最新完全結果の固定4列、検索先行順の出力、版と公開世代の保存前確認を実装した。
  共有フォーマッターでUTF-8の全出力を事前計測し、指定列の数式接頭辞を無害化する。
  通常一覧は既存の表示行・列・番号・引用・改行規約を維持する。
- 基点：`efedba69cce0da73b2433c275007367a482b2015`。
  製品差分 SHA-256：`6010d4dd3430ba5292c741781e98cb3da6957c513a3aa879974bb86e12efdd72`。
  [証跡マニフェスト](/private/tmp/ajs-as4-evidence/manifest.md) に全入力・最終差分・検証を索引化した。
- 最終非 UI の `pnpm test` 全構成段階が成功した。
  Desktop stable 1,025件、最低1.75.0、Chromium Web、型・production build・アーキテクチャ。
  Web は検証済みの既存 stable キャッシュを使用した。
- ローカル DOM の影響する3ケース成功。両モードの同一ペイロード、通常CSVとフィルター・列・
  ソートからの独立、失効・上限拒否を既存メッセージ捕捉で確認した。
- qlty 0.645.0 の前スライス修正後証跡を基点として再利用した。
  基点差分はゲートメタデータ2パスのみ。最終公式 SARIF は check 1→1、smells 99→99。
  全指摘が一致し新規・悪化なし。集約成功、既存 YAML 指摘の全体check非ゼロを保持した。
- 独立実装レビューは指摘なしの Ready。完了承認を適用し、現行 PR ゲートを確認する。
  解釈・データ保護・通常一覧/既存ホスト保存の互換性を維持した。

## スライス5. 詳細検索の切替と選択欄

- 状態：SLICE_COMMITTED。層4の現行先端の必須ゲートと追加範囲の人承認を確認済み。
- 価値・受入：AS-5。使用者が通常検索への戻り方を認識でき、
  最近の検索・保存済み検索のラベルと空選択肢を判別できる。
- Solution Shape：Presentation の既存 `UnifiedSearchToolbar` が
  `advanced.open` に応じてローカライズされた表示文を切り替える。
  `aria-expanded`、`advanced.toggle`、詳細検索フォームの名前を維持する。
  `message_en.ts` の新しいキーと位置対応する `message_ja.ts` の値を追加する。
  `AdvancedSearchControls.tsx` の `HistoryControls` と保存済み検索欄は
  空の選択肢がある native MUI TextField select を使用する。
  これらの欄に既存の `slotProps`（`select.native` と `inputLabel.shrink`）を適用し、
  空値でもラベルを浮上させる。その他の選択欄の表示や状態、検索条件・履歴・保存の契約を保持する。
  新しい抽象化、依存関係、状態管理は必要ない。
  既存 workbench の `exerciseNarrowAdvancedSearch` と
  `exerciseAdvancedFlowGroupFocus` の
  開く操作は従来の `advancedSearch.title`、閉じる操作は別の locator で
  `advancedSearch.backToBasic` を参照する。既存の keyboard・click 操作と全アサーションを維持する。
- 正確な実装・検証支援パス：
  - `src/presentation/webview/editor/UnifiedViewerApp.tsx`
  - `src/presentation/webview/editor/shared/AdvancedSearchControls.tsx`
  - `src/resource/i18n/message_en.ts`
  - `src/resource/i18n/message_ja.ts`
  - `src/test/ui/unifiedViewerIntegration.test.tsx`
  - `src/test/support/unifiedViewerWorkbench.ts`（追加承認対象）

- 検証対象・階層・手法：
  - 既存 DOM ケース `reuses saved and successful recent searches` を拡張し、
    ボタンの閉時・開時・再開時のラベルと `aria-expanded`、基本検索の復帰、
    最近・保存済みの空選択時のラベル浮上（実ラベルの shrink 状態）、
    アクセシブルな名前と空選択肢、選択・クリア後の状態を決定論的に検証する。
    既存の保存・履歴・失敗・応答のアサーションを維持する。
  - 既存 `runs compound searches from Flow` ケースの明示的な閉鎖側のボタン名も
    新しい契約に更新し、該当ケースを再実行する。新しい UI テストスイートは設けない。
  - 既存のローカル JSDOM 初期化・コンパイル済み対象テストの選択実行を使用する。
    前回の実行証跡は `/private/tmp/ajs-as4-evidence/manifest.md` にある。
    型検査（`rtk pnpm exec tsc -p tsconfig.test.json`）と既存本番ビルドを実行する。
    日英の対応順序と文言を確認する。開発中の実際の配置のスポット確認は任意とする。
  - 品質契約に基づく基点・最終の公式 SARIF、最終 qlty 集約、変更文書 lint、
    承認パス、リンク・構造と diff check を記録する。基点証跡の再利用は鮮度契約に従う。
  - 既存 packaged workbench が2つの操作を Desktop stable・最低1.75.0 と Chromium Web で
    共通実行するため、その3構成段階を既存のコンパイル済みランナーで実行する。
    `runDesktopClipboardSmoke` を両版、`runFlowImageWebSmoke` を Web で使用し、
    既存の Web アクセシビリティバンドルを含む準備入力・成果物を確認する。
    420px でのキーボードによる開閉と非表示状態、Flow の明示クリックによる閉鎖と焦点の
    既存アサーションを成功させる。既存ランナーの段階単位で実行し、テストの分離・ランナー変更は行わない。
    過去の同一構成段階の起動・キャッシュ利用手順は `/private/tmp/ajs-as3-evidence/manifest.md` にある。
  - 修正前のスライス5の本番ビルド、該当 DOM 2件、翻訳対応の結果は関連入力・設定・ツール・
    網羅性の一致を確認できる場合に限り再利用する。テストソース変更後の型検査と
    変更範囲を含む最終品質検査を実行し、基点証跡は新しい計画基点との一致を評価する。
    共通契約・ホスト・エントリー・設定・検索動作は従来どおりである。
    GitHub の現行先端の必須非 UI、CodeQL と Qlty Cloud ゲートを維持する。
- 境界：操作表示、MUI ラベル配置、既存テストの閉鎖時 locator。恒久文書・検索状態・CSV・ストア・ホスト・CI を変更しない。
- 承認：追加パスと検証範囲は独立計画レビュー Ready 後に人が明示承認した。
  独立実装レビュー Ready 後に追加の個別人承認を求めず、最終承認は Feature Close に集約する。
- リスク：呼称変更による誤った開閉操作・a11y 名、翻訳キーの位置ずれ、
  空選択時の表示回帰、既存狭幅・Flow workbench の閉鎖時 locator 不整合。
  既存の DOM・型・対応順と上記 packaged workbench 検査で抑える。

<a id="slice-5-implementation-evidence"></a>

### スライス5の実装証跡

- 承認済み6製品・検証パスと TASKS・TRACEABILITY を変更した。
  通常検索に戻る日英の切替表示・開閉状態の維持、2選択欄の常時ラベル浮上を実装した。
  独立レビュー P2 に対して既存2操作の閉じる locator を修正し、既存アサーションを維持した。
- 基点：`41970bb33c10e32c5afff9322f8f377ccc37d582`。
  製品差分 SHA-256：`5133c9dc3f8347cd11226eea0c43a1a7c1ba93c2a31c2a789a285750fb9bc5c3`。
  [修正後証跡](/private/tmp/ajs-as5-repair-evidence/manifest.md) に最終差分と検証を索引化した。
- 旧証跡との全追跡入力の SHA-256 比較で関連入力・設定・ツールの一致を確認し、
  既存ローカル DOM 2件、本番ビルド、日英対応の成功結果を再利用した。
  修正後の型検査と Web アクセシビリティ用バンドルが成功した。
- 既存 packaged workbench の Desktop stable 1.151.1、最低1.75.0、Chromium Web の
  全3構成段階が成功した。420px のキーボード開閉、Flow のクリック閉鎖と焦点を含む。
- qlty 集約成功。初回のログ書込み権限エラーと再実行の記録を保持した。
  再計画の仕様文書変更を含む正確な基点の公式 check を再取得した。
  影響のない基点 smells の証跡を再利用し、最終公式 SARIF は check 2→1、smells 99→99 で新規・悪化なし。
  基点の TASKS 整形指摘は解消した。
- 独立再レビューは指摘なしの Ready。完了承認を適用し、現行 PR ゲートを確認する。

## Feature Exit

- 旧 Close の後に追加されたスライス5を含む全受入条件と現行先端の必須ゲートを確認する。既存スライスの有効な証跡を再利用し、
  具体的統合懸念がある場合のみ影響する検証を追加する。
- 恒久反映の予定：
  `docs/requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md`、
  `docs/requirements/use-cases/uc-export-advanced-search-csv.md`（新規）、
  `docs/requirements/use-cases/README.md`、
  `docs/requirements/domain-rules/interpret-jp1-parameters.md`、
  `README.md` と `CHANGELOG.md`。既存一覧 CSV の責務は保持する。
- 終了承認後の削除範囲：
  `docs/specs/features/advanced-search/SPECS.md`、
  `docs/specs/features/advanced-search/TASKS.md`、
  `docs/specs/features/advanced-search/TRACEABILITY.md`。
- 最上層 PR に完了・承認・統合証跡を残す。
  [Feature Exit](../../README.md#feature-exit-review-output) と
  [標準スタック](../../README.md#github-standard-stacked-pull-requests) に従う。
  全範囲の Closure Approval と Human Merge Approval を最終ゲートで取得する。
