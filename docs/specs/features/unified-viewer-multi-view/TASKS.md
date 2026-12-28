<!-- markdownlint-disable MD033 MD013 MD060 -->

# 機能タスク: Unified Viewer Multi-view Support

## エージェントへの要点

- 選択機能: `docs/specs/features/unified-viewer-multi-view`。Replanning、比較基準は `main` の `dc98b46f6831c392c991700fe262799a984622a0`。
- ライフサイクル状態: S0 は `SLICE_COMMITTED`、S1 は `SLICE_APPROVED`。S0b PR #382 のゲート通過済み先端 `c9fa188d702114483882d0e8cf2ef9b21d1fcfcb` を S1 の新基点とする。S1 の二人の独立レビュー Ready と自動承認を取得済み、完了コミット待ち。
- 目的・受入契約: [SPECS](SPECS.md)。Main は独立セッションの入口、復元範囲、競合順序、定義更新、Semantic Diff の対象と overlay を決定した。
- 次: S1 をコミット・PR 公開し、正確な先端の GitHub / Cloud ゲートを確認する。旧基点の品質 NG は履歴として保持する。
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

S1 完了レビュー: 二人の `implementation-reviewer` が基点 `c9fa188d702114483882d0e8cf2ef9b21d1fcfcb`、追跡差分 SHA-256 `2baade52318ce8789cb570d448039a3bbee2869947625659da2495ff15c40384`、新規 `viewerSessions.ts` SHA-256 `d3b15bfd7bef9722a0af31742aeb4a0ea98b1062ebddb94e50c6236706a1bc0a` を Ready と判定。Main は依頼範囲と `/tmp/unified-s1-manifest.json` の証跡に基づき自動承認した。旧 UI timeout の直接原因は未確定として履歴を保持する。本段落はゲート記録である。

S0b 完了レビュー: `implementation-reviewer` は基点 `bd248ae367d4b8768f00d08ae3fcb87f04c61a7b`、パッチ SHA-256 `0a818ff37bd8b5f8c835aac29a300ec79bc3f388df917d2d120e5c0c677c36e5` を Ready と判定。Main は依頼範囲と `/tmp/unified-s0b-implementation-manifest.txt` の証跡に基づき自動承認した。本段落はゲート記録である。

S0b 重複整理の再計画レビュー: `plan-reviewer` は基点 `c57c77ffda667766515302f0c79f0d9a69a46711`、TASKS SHA-256 `f8fcc06cd7a75137f7a19f6f0d59c2a1d674cf4213af3b40cf15db81fa69c64f` を Ready for approval と判定。Main は利用者の非決定性対策依頼に基づき、記載された範囲を自動承認した。

S0b 再計画レビュー: `plan-reviewer` は TASKS SHA-256 `6e91e64a757c6628648eda262ea643a395734de5fceff181147311b5edd79b6e` を Ready for approval と判定。Main は利用者の非決定性調査・再計画依頼の範囲内で自動承認した。実入力の適格性は実装時に検証し、不明は Missing とする。

計画レビュー: `plan-reviewer` が基点 `dc98b46f6831c392c991700fe262799a984622a0`、SPECS SHA-256 `834f4e0cf3b7a4209ec4539079aa5d34332e21eee9e6d7c6b33e683621bfa4a0`、レビュー前 TASKS SHA-256 `1622c11012f384b8d5c5fee243e651e34134edfd1548ba5c82b5e50586b558dc` を対象に Ready for approval と判定。Main は利用者が依頼した Phase 5 の範囲として、SPECS と TASKS に記載した S1–S3 の計画と正確なパスを自動承認した。本段落と状態索引はゲート記録であり計画の実質的変更ではない。

承認方式は依頼範囲に対する独立レビュー優先の自動承認。各層は各自の計画・実装差分、レビュー、承認、検証と完了コミットを持つ。既存の初回計画コミットは現在の S0 層に含まれる。以下の名前は予定であり PR や先端の存在を示さない。

再計画レビュー: `plan-reviewer` は基点 `dc98b46f6831c392c991700fe262799a984622a0`、HEAD `0759afaf6f9645afe0e83021edd2cd963a20ea23`、レビュー前 TASKS SHA-256 `c9884c0df8c78577ad5ccf39398bcb6a76f2fcbfd7a2b7d158755ee313bbb242` を Ready for approval と判定。Main は利用者の検証方針見直し依頼に基づき、記載された S0 と影響する S1 の再計画を自動承認した。状態索引と本段落はゲート記録である。

再計画の契機は公式 SARIF Multitool が対応付けを提供する一方、対応済み測定値の数値悪化を判定できず、現行の公式比較のみという品質契約では S1 の比較が Missing となったこと。Main は公式対応付けを維持し、固定サンプルで検証した汎用クエリによる限定的な数値判定を選択した。既存承認は当時の範囲の来歴として保持し、この再計画は独立レビューと新たな承認を要する。

| 層  | ブランチと PR 基点                                                  | 基点・先端と状態                                                                                                              |
| --- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| S0  | `feature/unified-viewer-multi-view` → `main`                        | 基点 `dc98b46f6831c392c991700fe262799a984622a0`、PR #381 現行先端 `12cdb6c4f6653d96a2400391afa5e283bbe32110`、必須ゲート Pass |
| S0b | `feature/unified-viewer-multi-view-quality-stability` → S0 ブランチ | 基点 `12cdb6c4f6653d96a2400391afa5e283bbe32110`、PR #382 先端 `c9fa188d702114483882d0e8cf2ef9b21d1fcfcb`、必須ゲート Pass     |
| S1  | `feature/unified-viewer-multi-view-independent-v2` → S0b ブランチ   | 基点 `c9fa188d702114483882d0e8cf2ef9b21d1fcfcb`、未コミット実装、PR 未作成                                                    |
| S2  | `feature/unified-viewer-multi-view-sync` → S1 ブランチ              | S1 の公開済み現行先端を基点に作成、先端・PR 未作成                                                                            |
| S3  | `feature/unified-viewer-multi-view-migration` → S2 ブランチ         | S2 の公開済み現行先端を基点に作成、先端・PR 未作成                                                                            |

S0 の計画・完了コミットは S1 の未コミット製品差分を含めない。Main は既存差分と未追跡製品ファイルの内容・パスを識別して安全に保全し、S0 の検証入力とステージ済み差分から除外する。無関係な `sdd-progressive-disclosure` も変更しない。S0 の PR と正確な先端の必須 GitHub CI・適用 Cloud ゲートを確認してから S1 ブランチを作り、保全した差分を復元して範囲と内容を照合する。保全・分離・復元を確認できなければ停止する。以降も直前 PR の正確な先端に対するゲートを確認し、下層を先にマージしない。各層のレビュー・承認・検証・PR と基点・先端を共通マニフェストに記録する。

## S0 — 再利用可能な品質比較契約

**価値:** 公式の対応付けを維持しつつ、測定値の方向が明確な対応済み指摘を再現可能に比較できる。独立した全機能向け検証ポリシーとして適用できる。

**受入条件:** `validation.md` の品質契約と実行手順で公式 SARIF と公式 Multitool による対応付け、新規指摘ゼロ、完全かつ同条件の分析、集約・Cloud ゲートを維持する。対応済み測定値に限り既存の汎用クエリツールの明示的な限定クエリを認め、測定値と悪化方向、対象全件、入力・コマンド・バージョン・終了状態・出力と判定を記録する。対応・測定値・方向が不明、欠損、曖昧な場合は Missing とし、悪化は NG とする。改善・悪化・同値・欠損を含む固定サンプルで同じクエリの判定を検証する。独自パーサー・新規比較プログラムは禁止し、独立レビューで対象漏れと誤判定を評価する。

**正確な変更パス:** `docs/specs/validation.md` の品質契約・判定・実行手順。恒久文書ゲート: 共通の継続的な検証ポリシーであり複数機能で再利用でき、既存の責務を持つ文書だけに重複なく記録する。実装・テスト・生成物・設定の変更は含めない。固定サンプルと出力は検査対象外の証跡として保持し、リポジトリに新規プログラムを追加しない。

**実現可能性の調査:** Microsoft SARIF Multitool 5.10.0 の `match-results-forward` で基点を先に注釈し、その出力を `-r` として最終を注釈する。最終の `updated` の `properties.ResultMatching.PreviousGuid` を基点の一意な `guid` に対応させる。jq 1.7.1 の限定クエリは `qlty:function-complexity` の `properties.actual` が両側で数値の場合だけ、大きい値を悪化と比較する。対象のルール・型・GUID が不明、基点が一意でない、または重大度が異なる場合は Missing。証拠 `/tmp/unified-s1-query.jq`、`/tmp/unified-s1-seed.sarif`、`/tmp/unified-s1-seeded-final.sarif`、`/tmp/unified-s1-query-real.json` は実例 10 → 9 を improved と示す。`/tmp/unified-s1-synthetic-final.json` と `/tmp/unified-s1-query-synthetic.json` は改善・悪化・同値・数値欠損・対応欠損・型違い・未知ルールを検証し、期待状態の jq 比較は終了 0。これは実現可能性の限定実証であり S1 の品質 Pass や他ルールの方向を示さない。

実装時は各 `check` / `smells` の全 run・全結果を公式出力の New / Updated / Unchanged / Absent に分類し、未分類や重複・曖昧な対応を Missing とする。新規は NG。数値方向と重大度を明示できる全対応済み対象について、ルールごとの比較可能性・完全な対象数を照合して限定クエリを検証する。未対応ルール・方向・型、欠落、非一意、クエリの未検証は Missing とし、実証クエリを全ルールに一般化しない。公式照合が出力した対応を変更せず、基点と最終の一意な参照、コマンドとバージョン、全対象・件数、実データと固定サンプルの出力・終了状態を保持し、誤判定を独立レビューする。実装で包括的に判定できない対象が残るなら S1 は合格不可で Main に戻す。

**依存・承認境界:** 本再計画の独立 Ready、Main の承認と計画コミットが前提。S0 の独立実装レビューと承認後に完了コミット・PR を作成する。S1 の品質結果は S0 の契約が有効になる前に Pass としない。範囲・比較方式の追加判断が必要なら Main に戻す。

**検証:** 変更 Markdown の lint、相対リンク・アンカー・構造、`rtk git diff --check`、対象パスを確認。ポリシーの静的運用シナリオは役割権限・委譲、状態・承認、停止、修正ループ、スタックのレビュー・マージ境界、GitHub ゲート、保留・部分完了・完了を含める。品質の静的運用シナリオで新規、対応済みの改善・悪化・同値、欠損・曖昧、公式対応付け失敗、条件不一致と集約失敗を評価し、誤って Pass とならないことを確認。実際の固定サンプルと限定クエリについて入力・ツール版・コマンド・終了状態・出力を保存し、独立レビューで全対象の網羅と方向を確認する。これは検証手順の変更であり製品契約や qlty の分析入力・設定・選択範囲自体は変更しない。リスクは公式対応付けの曖昧さ、数値方向・対象漏れ、クエリの暗黙変換による偽合格であり、不確実なら Missing とする。

**S0 完了ゲート:** `implementation-reviewer` は基点 `e987e550f12d6792cc9302ae40c73cf4cf4dd298`、レビュー済みパッチ SHA-256 `f19906ad5c1edeb3c093ec0a15addc696992bfaa4a616b611ef5a38c04eaffae` を Ready と判定。Main は承認済み S0 の範囲と証跡 `/tmp/unified-s0-manifest.txt` に基づき自動承認した。状態索引と本段落はゲート記録。

**実装・準備状況:** `validation.md` のみを製品・恒久ポリシー変更とし、公式対応付けと全件分類、検証済み限定クエリ、Missing / NG を記載した。独立レビューの重複参照と重大度既定値の指摘に対応し、全 run の一意性と SARIF 既定値の解決または Missing を明記、固定サンプルを追加した。Solution Shape は既存の検証ポリシーが契約を所有し、公式 Multitool と既存の汎用ツールを利用する。新規プログラム、依存、製品動作、Desktop / Web、プライバシーへの変更はない。固定サンプルと静的シナリオ、検証・識別情報は `/tmp/unified-s0-manifest.txt`。追跡性は本書末尾の S0 行で維持し別ファイルは不要。独立再レビュー、完了承認・コミット、PR と現行先端ゲートは Pending。実データ全対象への適用可能性は S1 で確認し、不明なら Missing とする。

## S0b — 未使用の Domain 列ラベル投影の整理

**契機・価値:** S0b の先行計画は公式 Qlty の非決定的測定を補助観測で分類する方針だったが、承認済みの全入力に対する部分木の前提を公式出力から確認できず、実装不能となった。元の再計画承認・コミットの来歴と S1 の NG を保持し、当該方針を本計画に置き換える。利用されていない Domain 側の表示用列ラベル投影を取り除き、実製品が使う Presentation 側に責務を一本化する。検出回避のみの構文変更は行わない。S0 の完了・承認・PR #381 は変更しない。

**現状と設計:** `ajsTableColumnLabels` とその専用型・`ajsTableColumnHeaderLang` は `nls.test.ts` と同じ Domain 実装内部以外に参照がなく、Presentation の表列定義は `unitInformationTableColumnLabels` を使用する。双方は同じ静的資源を参照するが Domain と Presentation の相互依存は許されず、共通層を追加しない。S0b は Domain の未使用投影、専用型と専用資源 import だけを削除し、現在の Presentation 実装・資源・一般的な `localeString` 等を保持する。export 削除はリポジトリ内部の未使用 API に限る。`package.json` は private、Desktop / Web の入口は拡張機能の bundle、`src/extension.ts` は activate / deactivate を公開し、配布対象から `src/` を除外するため、拡張機能の外部公開 API の削除ではない。リポジトリ内部パスを非公式に直接 import する外部利用は本契約の対象外。実装前に参照と配布境界が異なることが判明すれば停止し Main に戻す。

変更前の両投影の 190 キー × en・ja・unsupported・ja-JP の 760 件と既存期待値 7 件が一致し、後二言語は英語へフォールバックした調査は `/tmp/unified-s0b-column-parity-prechange.json`（SHA-256 `9e69536e2fcd8a5a4f4aecfdc7ceae62f693b8f0713d078dee2ae6ab9906c87a`、HEAD `c57c77ffda667766515302f0c79f0d9a69a46711`、入力 hash・コマンド・版・出力・終了 0）を参照する。これは実装後のテストや品質 Pass を代替しない。

**受入条件:** 利用者が観測する表ヘッダー、列・サブグループ、英語・日本語・未対応言語のフォールバック、Desktop / Web と VS Code 1.75 の動作を保持する。元の `nls.test.ts` の 7 期待値を Presentation 側契約へ移し、既存 3 値と重複しない 4 値を追加して全 7 値を保持する。構造化 accessor の group、column、subgroup、subgroup column と対象言語を検証し、未知言語・欠落キーの既存挙動を変更しない。Domain の他の翻訳関数と呼び出しを保持し、資源の削除や Domain から Presentation への依存、新規依存・レイヤー・設定変更は行わない。

**正確な変更パス:** 製品は `src/domain/services/i18n/nls.ts` の未使用投影 `ajsTableColumnLabels`、その専用型群、専用 `ajsTableColumnHeaderLang` と `@resource/i18n/ajscolumn` import の除去に限る。検証支援は `src/test/suite/nls.test.ts`、`src/test/suite/unitInformationLocalization.test.ts`。計画は `docs/specs/features/unified-viewer-multi-view/TASKS.md`。除外: `src/presentation/webview/editor/unitInformationLocalization.ts`、列定義、資源、他の製品・設定・生成物・依存。追加パスや利用者向け動作の変更が必要なら Main に戻す。既存機能と利用者向け動作が変わらないため CHANGELOG の更新は不要。新しい恒久検証文書変更も不要とし、`docs/specs/validation.md` の現行契約を維持する。

**検証とリスク:** 移管先で元の 7 期待値を重複なく保持し、en・ja・unsupported と ja-JP、group / column / subgroup / subgroup column、欠落・範囲外について既存実態に基づく境界テストを行う。元の 760 件の比較対象は、削除前にキー・言語・値の全組を入力 hash とともに保存し、実装後の Presentation の全組と機械照合する。既存の調査記録は各値を保存していないため代用しない。パリティテストを既存テストに重複なく組み込む。Domain の既存 NLS と unit definition の回帰、表列の DOM / a11y 境界、TypeScript・ビルド・全アーキテクチャ依存カタログ、Desktop stable / VS Code 1.75 / Web を検証する。公開前に影響 suite と UI、必須ホスト・ビルド・品質を実行し、公開後の現行先端の必須 GitHub / 該当 Cloud ゲートを確認する。過少な投影テスト、未知キーや fallback の差、内部参照漏れ、両層の誤った依存が主なリスク。

**品質と証跡:** Qlty の通常設定・同一バージョン、`--all` と公式 `check` / `smells` の基点・最終 SARIF を使用し、公式 Multitool の全件対応と検証済み汎用クエリで新規・悪化をゼロとする。基点と最終の全対象・追跡 / 未追跡 / 無視入力・設定・依存・版・終了状態と全結果を記録し、最終集約を実行する。削除した重複群が absent であることだけでは全体 Pass としない。不明・曖昧は Missing、新規・悪化は NG。過去の S1 公式 NG は削除せず、再試行で上書きしない。新しい S1 基点・最終でも同じ全体品質比較を新規取得し、異なる非決定的指摘が残れば停止する。証跡は `evidence.md` の共通マニフェストに保持し、機能終了後も PR から参照可能にする。

**依存・承認・保全:** 本実質的な再計画は独立 plan-reviewer の Ready、Main の承認と現行 S0b ブランチの新しい計画コミットが前提。S0b の旧承認 `6e91e64a757c6628648eda262ea643a395734de5fceff181147311b5edd79b6e` と旧計画コミット `c57c77ffda667766515302f0c79f0d9a69a46711` は履歴として保持し、新方針を承認したものとしない。S1 の保全 stash `47d3e2306e229973692dfb43eea74abb9f981dc3` と無関係な `docs/specs/features/sdd-progressive-disclosure/` を変更せず、Main が差分・内容 hash を照合する。S0b のレビュー・承認・完了コミット後、PR を S0 ブランチ向けに公開し、正確な先端の必須 GitHub / 適用 Cloud ゲートを通してから S1 をその先端に移し、保全内容を復元・照合する。S1 の基点依存品質観測と影響する全検証・レビューを更新し、S2 / S3 は各直前 PR のゲートに依存する。Feature Exit は最上層で必要な恒久文書反映と選択機能フォルダー削除を評価し、Closure Approval・Human Merge Approval を取得する。

**S0b 実装・検証索引:** Domain の未使用列投影を削除し、7 期待値を Presentation の契約へ移管。全 190 キー・4 言語の変更前値と変更後の比較は `/tmp/s0b-760.json`、`/tmp/s0b-compare.cjs`。Desktop stable / 1.75 / Web の `pnpm test` は権限昇格後 Pass、初回のサンドボックス実行はホスト起動 SIGABRT。全 UI と Qlty 集約は Pass。変更前の公式基点・最終の照合は新規 0、対応済み数値は全件同値。基点対象は当時の一次記録と入力 hash・Git blob の照合で裏付けた。記録は実行中の一時的な内容変更を証明せず、境界の約 1.05ms の差を保持する。後日の no-cache 再観測と当初の観測差は補助証跡として保持し、独立再レビューは Pending。従来 S1 NG は保持する。追跡性は末尾の S0 行を継続し、別 TRACEABILITY は不要。詳細と最終識別は `/tmp/unified-s0b-implementation-manifest.txt` を参照。

## S1 — 同一定義の独立調査

**価値:** 既存タブを維持しつつ、同一定義を独立した Unified Viewer として開き並べて調査できる。S2 がなくても、各ビューは既存の単一パネル検索・表示を独立に使用できる。

**受入条件:** ソースエディターから明示的な独立表示コマンドで同一定義の追加パネルを開く。既存 Unified コマンドは標準パネルを再利用する。各パネルは独立検索・選択・表示コンテキストと履歴を持ち、文書更新を受ける。一方の閉鎖・生成失敗・メッセージ失敗が他方を消さない。文書閉鎖・名前変更、非表示・再表示、テーマ変更は既存動作を保つ。異なる定義の隔離、Desktop / Web、最小 VS Code、既存 List / Flow コマンドと Semantic Diff を維持する。

**承認対象の正確な製品パス:** `package.json`、`src/bootstrap/extension/viewerWiring.ts`、`src/presentation/vscode/commands/openPreviewCommand.ts`、`src/presentation/vscode/webview/ViewerFactory.ts`、`src/presentation/vscode/webview/WebviewStore.ts`、`src/presentation/vscode/webview/WebviewMediator.ts`、`src/presentation/vscode/webview/viewerMessageRouting.ts`。新規 `src/presentation/vscode/webview/viewerSessions.ts` はパネル・セッションの識別と所有権を担う。`CHANGELOG.md` は独立表示の利用者向け変更を記録する。

**検証支援パス:** `src/test/suite/viewerFactory.test.ts`、`src/test/suite/viewerWiring.test.ts`、`src/test/suite/viewerMessageRouting.test.ts`、`src/test/suite/webviewMediator.test.ts`、`src/test/suite/openPreviewCommand.test.ts`、`src/test/suite/packageManifest.test.ts`、`src/test/suite/extension.test.ts`、`src/test/suite/webSmoke.ts`、`src/test/ui/extensionTabs.test.ts`、`src/test/support/unifiedViewerWorkbench.ts`、`src/test/support/flowImageDesktopWorkbench.ts`、`src/test/support/flowImageWebSmoke.ts`。

**依存・境界:** S0b 完了とその PR 現行先端ゲート。複製による同期、旧ビュー移行、永続復元は含めない。標準パネルが閉じた場合、次の既存コマンドは標準パネルを新規作成し、独立セッションを標準に昇格させない。生成途中の失敗は生成したパネルと登録のみ取り消す。

**検証:** 単体・ホスト契約の状態遷移と同値分割で標準・独立・異なる URI、複数閉鎖順序、更新、名前変更、登録・通知・破棄失敗を検査。DOM / 実ホストで各パネルの独立操作と非表示復帰を確認。公開前に対象 suite、影響 UI、ビルド・型、Desktop stable / 1.75 と Web の自動ホスト検査、アーキテクチャと品質証跡を共通規則どおり実行。リスクは URI map の置換による古いパネル処分・イベント送信漏れ、標準パネルの誤選択、ホスト API 差。

**再計画後の検証:** S0 の契約に従い、S1 の直前基点と復元済み最終内容について、追跡・未追跡・無視対象の生成入力を含む分析対象全体、各 driver の対象一覧、設定・依存関係・ツール版を照合する。無関係な入力を基点と最終に暗黙混在させない。既存 `/tmp/unified-s1-manifest.json` の結果は入力・網羅性・鮮度が一致すると証明できる範囲だけ再利用し、不足する基点・最終観測と比較を更新する。公式対応付けと全対象の限定クエリ、固定サンプルの証跡を記録し、不明な対応・方向・欠損は Missing、悪化は NG とする。既存の実装レビュー指摘と対応を保持し、影響する再レビューとホストに必要な二人目のレビューを受ける。品質・テスト・UI の過去の Pass は現行入力との照合前に再利用しない。

### S1 実装・検証索引

- 独立レビュー追加調査で New Untitled と標準ビューのコマンド取り違えを実証。テスト支援を候補行全体の完全一致に修正し、標準 ID の再利用と独立タブ 1 件の追加を前後のタブ集合で確認した。修正後の全ホスト UI・`pnpm test` は Pass、品質集約と公式比較は新規・悪化 0。旧タイムアウトとこの不備の因果は証明できず、旧失敗は Missing として保持する。試行・失敗・証跡はマニフェスト `v2_s0b_base.exact_command_correction`。

- 独立レビューへの診断対応: 承認済みテスト支援で正確なコマンド候補の選択とタブ・通知・エラーを記録。全ホスト UI と Desktop stable の独立操作 3 回は Pass、候補 3 件から正しい行を選択した。旧タイムアウトは再現せず原因を実証できないため Missing を維持。変更後の品質集約と公式比較は新規・悪化 0、`pnpm test` は Pass。詳細はマニフェストの `v2_s0b_base.diagnostic_correction`。

- 新基点 `c9fa188d702114483882d0e8cf2ef9b21d1fcfcb` の全対象と検証は `/tmp/unified-s1-manifest.json` の `v2_s0b_base` に記録。品質集約 Pass、公式照合は新規・悪化 0、既存 yamllint 1 件は両側で同一。`pnpm test` は Desktop stable / 1.75 / Web で Pass。UI の逐次再試行は全ホストで Pass したが、初回の独立タブ待機タイムアウトは製品失敗とハーネス失敗を区別できず Missing。独立レビューは Pending。旧基点の NG は同マニフェストに履歴として保持する。

- 旧基点での品質観測・復元差分の履歴は `/tmp/unified-s1-manifest.json` の `s0_base_resume` を参照。集約 Pass、公式照合の New 0。smells の実入力は基点 393・最終 394 件で、増分は承認済み新規ファイルのみ。各対象の内容と無視対象の有無、分類クエリの固定サンプルを記録した。旧最終観測は新規ファイルを含まず、その NG は履歴として保持する。完全な入力での 3 観測は 2 回が同値・改善、1 回が未変更ファイル間の類似コード 2 件を 15→17 と判定し、NG は解消していない。当時の `pnpm test` 再試行と UI は Pass。

- 計画先端は `0759afaf6f9645afe0e83021edd2cd963a20ea23`。計画後の本ファイルの書式変更は Main が実施し、実質的な計画変更ではない。
- 標準パネルと独立パネルを別に保持し、パネル単位で登録・除去する。文書変更の debounce はパネル単位とし、閉鎖・名前変更・テーマ変更は対象の全パネルへ配信する。既存の Webview 内状態、Desktop / Web の境界、テレメトリー契約を保持する。同期や旧ビュー移行は S2 / S3 のまま。
- 変更パスと受入条件の対応、検査ログと内容識別は `/tmp/unified-s1-manifest.json` を参照。S1 の追跡対応は本書末尾の表で維持しており、別の `TRACEABILITY.md` は存在しない。
- 旧基点の `pnpm test`・UI・品質結果は履歴として保持する。現基点の品質集約と比較は上記の結果であり、旧基点の NG と区別する。
- 独立レビュー指摘に対応し、`extension.test.ts` / `viewerWiring.test.ts` で実配線の複数パネル更新・名前変更、`viewerMessageRouting.test.ts` で送信失敗後の他パネルの生存・更新を検査。Desktop 契約スイートと現基点の品質集約・比較は完了。独立再レビューと UI タイムアウトの原因特定は未完了。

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
- コード層は S0 完了後の [validation.md](../../validation.md) の qlty 基点・最終 SARIF、公式対応付けと検証済み限定数値比較、新規・悪化ゼロと `rtk pnpm run qlty` を適用する。整形の書き込み範囲を先に確認し、未承認パスに影響する場合は停止する。アーキテクチャ自動検査と Solution Shape の意味的レビューを別に記録する。共通契約・ホスト・設定に該当する層は二人目の独立レビューを追加する。
- 各 implementer は [evidence.md](../../evidence.md) の共通マニフェストを検査入力外に保持し、基点・最終内容識別、承認パスと実変更、コマンド・バージョン・設定・終了状態・生ログ、網羅性、qlty、ホスト・VS Code バージョン、レビュー・PR・現行 CI を記録する。未実行は Missing、公開後待ちは Pending とし Pass にしない。索引には参照と判定のみを追記する。証跡は機能フォルダー削除後もアクセス可能にする。
- 完了済み層の受入・検証・レビュー・承認・コミット参照を終了まで維持する。全スライスの後、feature-closer が恒久文書ゲートに基づき `docs/requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md`、関連 List / Flow UC、`README.md`、`CHANGELOG.md`、`docs/specs/roadmap.md` の必要最小限の反映を評価する。具体的な終了パスと選択機能フォルダーの削除は終了レビューで確定し、最上層 PR で独立レビューと明示 Closure Approval を受ける。終了コミット後に最終先端ゲートを更新し、別途 Human Merge Approval を取得して全層のマージを確認する。

## 追跡性

| 要求                                             | 対応  | 主な検証                                                              |
| ------------------------------------------------ | ----- | --------------------------------------------------------------------- |
| 公式対応付けと再現可能な数値判定                 | S0    | 固定サンプル・静的運用シナリオ・独立レビュー                          |
| 表列ラベルの互換性と未使用投影の整理             | S0b   | 760 値の前後照合、構造化 accessor・ホスト・品質検証                   |
| 列ラベルとフォールバックを維持し未使用投影を整理 | S0b   | 7 期待値・760 組の前後照合・DOM / ホスト・全体品質                    |
| 独立した同一定義、既存タブ再利用、パネル寿命     | S1    | factory / mediator・実配線更新 / rename・送信失敗、Desktop / Web タブ |
| 明示複製、共有・隔離、競合、更新、個別状態・履歴 | S2    | session 状態遷移、メッセージ、DOM / a11y、複数ホスト                  |
| 旧ビュー同等性、既存入口、Semantic Diff          | S3    | UC 同等性表、diff / 表示契約、Desktop / Web ホスト                    |
| 最低 VS Code、失敗通知、既存操作と互換性         | S1–S3 | 変更面ごとの契約・1.75 / Web・品質と現行 CI                           |
