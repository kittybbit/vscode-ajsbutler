<!-- markdownlint-disable MD033 MD013 -->

# 機能タスク: Unified Viewer Multi-view Support

## エージェントへの要点

- 選択機能: `docs/specs/features/unified-viewer-multi-view`。Planning、比較基準は `main` の `dc98b46f6831c392c991700fe262799a984622a0`。
- ライフサイクル状態: `PLAN_APPROVED`。独立レビュー Ready と Main の自動承認を記録済み。計画コミット後に S1 を実装する。
- 目的・受入契約: [SPECS](SPECS.md)。Main は独立セッションの入口、復元範囲、競合順序、定義更新、Semantic Diff の対象と overlay を決定した。
- 次: Main が計画コミットを行い、S1 を `implementer` に委譲する。
- 旧シェルは S3 の同等性検証前に削除しない。共有対象は検索条件・結果・選択、個別対象は表示コンテキスト・履歴・diff overlay。別定義・独立セッションは隔離する。

## 根拠と Solution Shape

基点の `WebviewStore` と `ViewerFactory` は URI ごとに一パネルを管理し、`WebviewMediator` は URI ごとに一つに文書変更を送る。`viewerMessageRouting` は URI による削除と生存判定を行う。`UnifiedViewerApp` の検索は `useViewerSearch`、履歴は `useAdvancedSearchProfiles` のパネル内状態である。旧 Table / Flow はそれぞれ `AjsTableViewerApp` / `AjsFlowViewerApp` と `tableViewer.tsx` / `flowViewer.tsx` のエントリーを持ち、共通の `TableContents` / `FlowContents` は Unified も使う。`semanticDiffFlowViewerBridge.ts` は旧 Flow に結合し、準備完了・文書・overlay・対象移動を扱う。`webpack.web-test.config.js` は旧 table エントリーで editor 設定を選ぶ。`package.json` には旧 custom editor 宣言とコマンドがあるが、基点のソースに serializer 登録はない。非表示からの復帰は生存パネルの契約であり、再起動永続化は本機能に含めない。

- VS Code Presentation がパネル識別、標準パネル、独立セッションとメンバーの生存期間を所有する。URI は文書の識別に使い、セッションの同一性には使わない。パネル単位の削除により他メンバーを残し、最後のメンバーで共有状態を破棄する。Bootstrap は構成のみ担う。VS Code の `createWebviewPanel` と `ViewColumn.Beside` を使い、独自ウィンドウ管理は作らない。利用可能な VS Code 1.75 API と Web を実機スモークで確認する。
- Presentation のホスト側セッション管理が有効な利用者操作の受信順、セッション版数と文書版数を所有し、JSON 検証済みメッセージを同じセッションだけに配信する。非同期検索結果には要求 ID と文書版数を付け、古い結果・閉鎖済み送信者・他セッションを拒否する。複数 Webview は直接接続しない。追加の責務は非同期パネル間の順序・隔離・寿命を担うため必要であり、既存の単一 Webview 内 React 状態や URI map では代替できない。
- Webview は既存検索とナビゲーションの描画・結果表示を担い、共有スナップショット適用時の再送を抑止する。入力途中の UI 編集と明示確定、失敗状態を既存 UC に整合させる。詳細検索履歴は操作元の生存パネルにのみ記録し、遠隔適用・複製・定義更新の再評価では追加しない。名前付きプロファイルの既存 workspace 保存契約は変更しない。
- 共通の検索・選択は絶対パスを使用する。文書変更では同一の受理済みスナップショットに対する検索だけを公開し、残る選択を保持、消失した選択を解除する。選択が一致結果にない場合は結果カーソルを一致なしにする。描画できない選択は維持し通知、代替対象へ移動しない。自動同期は受信側のキーボードフォーカスを奪わない。
- モード、ソート、フィルター、ズーム、展開、パネル配置、フォーカス、履歴と Semantic Diff overlay は各パネルに残す。検索結果への通常の範囲移動は許容し、他パネルのモードやズームを変更しない。テレメトリーに検索文字列・定義・パス・セッション ID を追加しない。
- 影響はホスト、メッセージ、UI、コマンド、Semantic Diff、パッケージ・バンドルと Desktop / Web テストに波及する。Domain、パーサー、JP1/AJS 解釈、生成物、依存関係追加、VS Code 最低バージョン変更は対象外。新しいレイヤー・依存方向や未列挙パスが必要なら停止して Main に戻す。

## スタックと承認

計画レビュー: `plan-reviewer` が基点 `dc98b46f6831c392c991700fe262799a984622a0`、SPECS SHA-256 `834f4e0cf3b7a4209ec4539079aa5d34332e21eee9e6d7c6b33e683621bfa4a0`、レビュー前 TASKS SHA-256 `1622c11012f384b8d5c5fee243e651e34134edfd1548ba5c82b5e50586b558dc` を対象に Ready for approval と判定。Main は利用者が依頼した Phase 5 の範囲として、SPECS と TASKS に記載した S1–S3 の計画と正確なパスを自動承認した。本段落と状態索引はゲート記録であり計画の実質的変更ではない。

承認方式は依頼範囲に対する独立レビュー優先の自動承認。各層は各自の計画・実装差分、レビュー、承認、検証と完了コミットを持つ。初回計画コミットは S1 に置く。以下の名前は予定であり PR や先端の存在を示さない。

| 層 | ブランチと PR 基点 | 基点・先端と状態 |
| --- | --- | --- |
| S1 | `feature/unified-viewer-multi-view` → `main` | 基点 `dc98b46f6831c392c991700fe262799a984622a0`、先端・PR 未作成 |
| S2 | `feature/unified-viewer-multi-view-sync` → S1 ブランチ | S1 の公開済み現行先端を基点に作成、先端・PR 未作成 |
| S3 | `feature/unified-viewer-multi-view-migration` → S2 ブランチ | S2 の公開済み現行先端を基点に作成、先端・PR 未作成 |

後続層の作成・作業前に直前 PR の正確な先端に対する必須 GitHub CI・検査と適用 Cloud ゲートを確認する。保留・失敗・欠落・旧先端は阻止する。下層を先にマージせず、統合専用 PR は作らない。各 PR の基点・先端・差分・レビュー・承認とゲートを共通マニフェストに記録し、この索引から参照する。計画 Ready 後の承認は Main が正確なレビュー済みパッチを特定して記録する。各スライスは `PLAN_COMMITTED` 後にのみ実装し、実装レビュー Ready と承認後に Main が完了コミット・PR 公開を行う。

## S1 — 同一定義の独立調査

**価値:** 既存タブを維持しつつ、同一定義を独立した Unified Viewer として開き並べて調査できる。S2 がなくても、各ビューは既存の単一パネル検索・表示を独立に使用できる。

**受入条件:** ソースエディターから明示的な独立表示コマンドで同一定義の追加パネルを開く。既存 Unified コマンドは標準パネルを再利用する。各パネルは独立検索・選択・表示コンテキストと履歴を持ち、文書更新を受ける。一方の閉鎖・生成失敗・メッセージ失敗が他方を消さない。文書閉鎖・名前変更、非表示・再表示、テーマ変更は既存動作を保つ。異なる定義の隔離、Desktop / Web、最小 VS Code、既存 List / Flow コマンドと Semantic Diff を維持する。

**承認対象の正確な製品パス:** `package.json`、`src/bootstrap/extension/viewerWiring.ts`、`src/presentation/vscode/commands/openPreviewCommand.ts`、`src/presentation/vscode/webview/ViewerFactory.ts`、`src/presentation/vscode/webview/WebviewStore.ts`、`src/presentation/vscode/webview/WebviewMediator.ts`、`src/presentation/vscode/webview/viewerMessageRouting.ts`。新規 `src/presentation/vscode/webview/viewerSessions.ts` はパネル・セッションの識別と所有権を担う。`CHANGELOG.md` は独立表示の利用者向け変更を記録する。

**検証支援パス:** `src/test/suite/viewerFactory.test.ts`、`src/test/suite/viewerWiring.test.ts`、`src/test/suite/viewerMessageRouting.test.ts`、`src/test/suite/webviewMediator.test.ts`、`src/test/suite/openPreviewCommand.test.ts`、`src/test/suite/packageManifest.test.ts`、`src/test/suite/extension.test.ts`、`src/test/suite/webSmoke.ts`、`src/test/ui/extensionTabs.test.ts`、`src/test/support/unifiedViewerWorkbench.ts`、`src/test/support/flowImageDesktopWorkbench.ts`、`src/test/support/flowImageWebSmoke.ts`。

**依存・境界:** 基点のみ。複製による同期、旧ビュー移行、永続復元は含めない。標準パネルが閉じた場合、次の既存コマンドは標準パネルを新規作成し、独立セッションを標準に昇格させない。生成途中の失敗は生成したパネルと登録のみ取り消す。

**検証:** 単体・ホスト契約の状態遷移と同値分割で標準・独立・異なる URI、複数閉鎖順序、更新、名前変更、登録・通知・破棄失敗を検査。DOM / 実ホストで各パネルの独立操作と非表示復帰を確認。公開前に対象 suite、影響 UI、ビルド・型、Desktop stable / 1.75 と Web の自動ホスト検査、アーキテクチャと品質証跡を共通規則どおり実行。リスクは URI map の置換による古いパネル処分・イベント送信漏れ、標準パネルの誤選択、ホスト API 差。

## S2 — 連携する複数表示

**価値:** 明示的な複製で同じ調査の検索・選択を分割表示し、個別の表示操作を維持できる。

**受入条件:** 生存 Unified パネルからキーボード到達可能な複製操作で隣の列に連携パネルを開く。初期状態と以後の基本・正規表現・詳細検索、結果・カーソル・選択を共有する。連携しない同一定義や別定義に伝播しない。発生順の競合、古い検索応答、定義更新、表示不能、片方の閉鎖・作成失敗・メッセージ失敗と最後の閉鎖を上記規則で処理する。検索履歴は各パネル、モード・ズーム・展開・ソート等は個別、フォーカスは受信側で奪わない。狭い幅でも操作と通知を利用できる。既存検索の無効入力・取消・制限・CSV・通知・テレメトリー契約を保つ。

**承認対象の正確な製品パス:** S1 の `viewerWiring.ts`、`ViewerFactory.ts`、`WebviewStore.ts`、`WebviewMediator.ts`、`viewerMessageRouting.ts`、`viewerSessions.ts` に加え、`src/presentation/webview/viewerHostMessages.ts`、`src/presentation/webview/viewerRequestMessages.ts`、`src/presentation/webview/editor/UnifiedViewerApp.tsx`、`src/presentation/webview/editor/UnifiedViewerLayout.tsx`、`src/presentation/webview/editor/unitInformationLocalization.ts`、`src/presentation/webview/editor/shared/AdvancedSearchControls.tsx`、`src/presentation/webview/editor/shared/HeaderSearchControl.tsx`、`src/presentation/webview/editor/shared/HeaderSearchField.tsx`、`src/presentation/webview/editor/shared/useHeaderSearchControlState.ts`、`src/presentation/webview/editor/shared/useViewerSearch.ts`、`src/presentation/webview/editor/shared/useAdvancedSearchProfiles.ts`、`src/presentation/webview/editor/shared/embeddedViewer.ts`、`src/presentation/webview/editor/ajsTable/TableContents.tsx`、`src/presentation/webview/editor/ajsFlow/FlowContents.tsx`、`CHANGELOG.md`。新規 `src/presentation/webview/editor/shared/viewerSessionMessages.ts` は共有 DTO と検証のみを担う。

**検証支援パス:** `src/test/suite/viewerFactory.test.ts`、`src/test/suite/viewerWiring.test.ts`、`src/test/suite/viewerMessageRouting.test.ts`、`src/test/suite/webviewMediator.test.ts`、`src/test/suite/viewerHostMessages.test.ts`、`src/test/suite/viewerRequestMessages.test.ts`、`src/test/suite/viewerEventBridge.test.ts`、`src/test/suite/runAdvancedViewerSearch.test.ts`、`src/test/suite/viewerRegexSearchClient.test.ts`、`src/test/ui/unifiedViewerIntegration.test.tsx`、`src/test/ui/extensionTabs.test.ts`、`src/test/suite/webSmoke.ts`、`src/test/support/unifiedViewerWorkbench.ts`、`src/test/support/flowImageDesktopWorkbench.ts`、`src/test/support/flowImageWebSmoke.ts`。新規 `src/test/suite/viewerSessions.test.ts` はホストの順序・隔離・寿命を契約として検証する。

**依存・境界:** S1 完了とその PR 現行先端ゲート。同期は同一セッションの確定状態に限り、履歴・表示状態・overlay は送信しない。セッションの作成・結合は明示的複製に限る。リビジョン不一致の結果と破棄済みパネルの操作は採用しない。新しい永続化・外部通信・検索エンジンの変更は含めない。

**検証:** 単体の状態遷移・境界値・不正メッセージ・順序逆転・遅延完了、ホスト契約の開く／複製／閉じる／失敗と隔離、DOM の通常・正規表現・詳細検索、結果カーソル、履歴と受信側フォーカス、無効入力・worker 不可・表示不能・定義更新を検証。二つのパネルで異なるモード、ズーム、展開、ソート、狭幅と a11y を実操作し、Desktop stable / 1.75 と Web の自動ホストで通信・分割・閉鎖を検証。公開前の共通検査と公開後ゲートを適用する。リスクは循環送信、検索結果の古い公開、更新中の不整合、意図しない履歴追加とパネル間情報漏れ。

## S3 — 既存入口と Semantic Diff の統合、旧シェル廃止

**価値:** 従来の一覧・フロー入口と Semantic Diff が同じ Unified Viewer を使用し、重複する専用 Webview を廃止できる。

**受入条件:** 既存 List / Flow コマンド ID とエディター入口を保持し、対象定義の標準 Unified パネルを開くか再利用してそれぞれ List / Flow にする。Semantic Diff は対象定義を同じ規則で解決し、Flow で対象を表示し、追加・削除・変更・確認要・関係の overlay と失敗通知を維持する。選択は同一連携セッションに共有し、overlay は対象パネルのみ。他の独立セッションと各パネルのモード・ズームは変えない。旧シェル削除前に一覧・フローの検索、列・ソート・フィルター、定義詳細、範囲・展開・ズーム、ナビゲーション、CSV・SVG・PNG・コピー、キーボード・a11y、失敗通知・テレメトリーを既存 UC と旧経路のテストに照合し Unified で同等性を証明する。ホスト差（Web の PNG 保存方法を含む）を維持する。

**承認対象の正確な製品・設定パス:** `package.json`、`webpack.config.js`、`webpack.web-test.config.js`、`src/bootstrap/extension/viewerWiring.ts`、`src/bootstrap/extension/semanticDiffFlowViewerBridge.ts`、`src/presentation/vscode/commands/openPreviewCommand.ts`、`src/presentation/vscode/webview/constant.ts`、`src/presentation/vscode/webview/viewerMessageRouting.ts`、`src/presentation/webview/viewerHostMessages.ts`、`src/presentation/webview/editor/UnifiedViewerApp.tsx`、`src/presentation/webview/editor/ajsFlow/useFlowViewerController.ts`、`src/presentation/webview/editor/ajsFlow/useFlowViewerEffects.ts`、`src/presentation/webview/editor/ajsFlow/FlowContents.tsx`、`src/presentation/webview/editor/ajsTable/TableContents.tsx`、`CHANGELOG.md`。削除対象は `src/presentation/webview/editor/tableViewer.tsx`、`src/presentation/webview/editor/flowViewer.tsx`、`src/presentation/webview/editor/ajsTable/AjsTableViewerApp.tsx`、`src/presentation/webview/editor/ajsFlow/AjsFlowViewerApp.tsx` の四つに限る。共有描画部品と既存コマンド ID は削除しない。

**検証支援パス:** `src/test/suite/viewerBundle.test.ts`、`src/test/suite/viewerWiring.test.ts`、`src/test/suite/viewerMessageRouting.test.ts`、`src/test/suite/viewerFactory.test.ts`、`src/test/suite/openPreviewCommand.test.ts`、`src/test/suite/packageManifest.test.ts`、`src/test/suite/extension.test.ts`、`src/test/suite/viewerTelemetry.test.ts`、`src/test/suite/semanticDiffWiring.test.ts`、`src/test/suite/semanticDiffExplorerFlow.test.ts`、`src/test/suite/semanticDiffFlowHighlights.test.ts`、`src/test/suite/webSmoke.ts`、`src/test/ui/extensionTabs.test.ts`、`src/test/ui/unifiedViewerIntegration.test.tsx`、`src/test/ui/tableShellIntegration.test.ts`、`src/test/ui/flowContentsIntegration.test.ts`、`src/test/ui/accessibilityDom.test.tsx`、`src/test/ui/showUnitDefinitionInteraction.test.ts`、`src/test/support/unifiedViewerWorkbench.ts`、`src/test/support/flowImageDesktopWorkbench.ts`、`src/test/support/flowImageWebSmoke.ts`。旧シェル対象テストは同じ行動契約を Unified 経路へ移し、削除や弱体化によって同等性を主張しない。

**依存・境界:** S2 完了とその PR 現行先端ゲート。同等性が不足する間は削除を行わない。既存コマンド、外部に観測される通知・イベント、ホスト別保存機能を保持し、旧 custom editor の宣言削除と既存タブへの影響をレビューする。Semantic Diff の source capture、差分意味、レポート、パーサーは対象外。

**検証:** 既存 UC と現行旧経路テストを照合する同等性表を共通マニフェストに作り、各項目の Unified 側テスト・手動でないホスト実行結果に対応させる。移行前の基点と最終で同じ対象・期待を確認し、差異は Missing / Failed とする。単体・境界で対象 URI、準備待ち・閉鎖・不正・再開・overlay の独立性、DOM / a11y で一覧・フローと diff、Desktop stable / 1.75・Web の自動ホストで各既存コマンド、保存とナビゲーションを検証。ビルド設定、最低 API、アーキテクチャ、品質と公開後 CI を共通規則に従い確認する。リスクは同一 URI の標準パネル選択、旧 custom editor タブ、overlay の誤配信、Web の保存、既存テレメトリーの意味の変化。

## 共通の検証・証跡・終了準備

- 各スライスの公開前に変更面に応じた対象単体・契約・DOM / a11y、`rtk pnpm run test:ui` に含まれる影響 UI と Desktop stable / 1.75・Web の自動ホスト、必要なビルド・型・アーキテクチャ検証を実行する。`test:ui` は広いランナーであり、対象限定が可能なら該当ランナーを使用し、必要なホスト網羅は省かない。非 UI 全体の `rtk pnpm test` と現行必須 CI は PR の正確な先端で確認し、CI 対象外の契約はローカルで補う。ホスト・共通メッセージ・設定変更は Desktop と Web の双方を要求する。
- コード層は [validation.md](../../validation.md) の qlty 基点・最終 SARIF、公式比較、新規・悪化ゼロと `rtk pnpm run qlty` を適用する。整形の書き込み範囲を先に確認し、未承認パスに影響する場合は停止する。アーキテクチャ自動検査と Solution Shape の意味的レビューを別に記録する。共通契約・ホスト・設定に該当する層は二人目の独立レビューを追加する。
- 各 implementer は [evidence.md](../../evidence.md) の共通マニフェストを検査入力外に保持し、基点・最終内容識別、承認パスと実変更、コマンド・バージョン・設定・終了状態・生ログ、網羅性、qlty、ホスト・VS Code バージョン、レビュー・PR・現行 CI を記録する。未実行は Missing、公開後待ちは Pending とし Pass にしない。索引には参照と判定のみを追記する。証跡は機能フォルダー削除後もアクセス可能にする。
- 完了済み層の受入・検証・レビュー・承認・コミット参照を終了まで維持する。全スライスの後、feature-closer が恒久文書ゲートに基づき `docs/requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md`、関連 List / Flow UC、`README.md`、`CHANGELOG.md`、`docs/specs/roadmap.md` の必要最小限の反映を評価する。具体的な終了パスと選択機能フォルダーの削除は終了レビューで確定し、最上層 PR で独立レビューと明示 Closure Approval を受ける。終了コミット後に最終先端ゲートを更新し、別途 Human Merge Approval を取得して全層のマージを確認する。

## 追跡性

| 要求 | 対応 | 主な検証 |
| --- | --- | --- |
| 独立した同一定義、既存タブ再利用、パネル寿命 | S1 | factory / mediator 契約、Desktop / Web タブ |
| 明示複製、共有・隔離、競合、更新、個別状態・履歴 | S2 | session 状態遷移、メッセージ、DOM / a11y、複数ホスト |
| 旧ビュー同等性、既存入口、Semantic Diff | S3 | UC 同等性表、diff / 表示契約、Desktop / Web ホスト |
| 最低 VS Code、失敗通知、既存操作と互換性 | S1–S3 | 変更面ごとの契約・1.75 / Web・品質と現行 CI |
