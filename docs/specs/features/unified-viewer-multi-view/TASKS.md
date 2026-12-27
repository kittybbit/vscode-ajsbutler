<!-- markdownlint-disable MD033 MD013 MD060 -->

# 機能タスク: Unified Viewer Multi-view Support

## エージェントへの要点

- 選択機能: `docs/specs/features/unified-viewer-multi-view`。Replanning、比較基準は `main` の `dc98b46f6831c392c991700fe262799a984622a0`。
- ライフサイクル状態: S0 は `SLICE_COMMITTED`、S1 は `IMPLEMENTING` のまま保全中。S0b の再計画は独立レビュー・承認待ち。S0 PR #381 の現行先端 `12cdb6c4f6653d96a2400391afa5e283bbe32110` を S0b の基点とし、S1 は S0b のゲート通過後に新基点へ移す。S1 の必須証跡・独立レビューは未完了。
- 目的・受入契約: [SPECS](SPECS.md)。Main は独立セッションの入口、復元範囲、競合順序、定義更新、Semantic Diff の対象と overlay を決定した。
- 次: S0b の再計画レビュー・承認・実装と現行先端ゲートを経て、S1 の新基点に対する検証と二人を含む独立実装レビューを受ける。S1 の品質 NG を保持する。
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

S0b 再計画レビュー: `plan-reviewer` は TASKS SHA-256 `6e91e64a757c6628648eda262ea643a395734de5fceff181147311b5edd79b6e` を Ready for approval と判定。Main は利用者の非決定性調査・再計画依頼の範囲内で自動承認した。実入力の適格性は実装時に検証し、不明は Missing とする。

計画レビュー: `plan-reviewer` が基点 `dc98b46f6831c392c991700fe262799a984622a0`、SPECS SHA-256 `834f4e0cf3b7a4209ec4539079aa5d34332e21eee9e6d7c6b33e683621bfa4a0`、レビュー前 TASKS SHA-256 `1622c11012f384b8d5c5fee243e651e34134edfd1548ba5c82b5e50586b558dc` を対象に Ready for approval と判定。Main は利用者が依頼した Phase 5 の範囲として、SPECS と TASKS に記載した S1–S3 の計画と正確なパスを自動承認した。本段落と状態索引はゲート記録であり計画の実質的変更ではない。

承認方式は依頼範囲に対する独立レビュー優先の自動承認。各層は各自の計画・実装差分、レビュー、承認、検証と完了コミットを持つ。既存の初回計画コミットは現在の S0 層に含まれる。以下の名前は予定であり PR や先端の存在を示さない。

再計画レビュー: `plan-reviewer` は基点 `dc98b46f6831c392c991700fe262799a984622a0`、HEAD `0759afaf6f9645afe0e83021edd2cd963a20ea23`、レビュー前 TASKS SHA-256 `c9884c0df8c78577ad5ccf39398bcb6a76f2fcbfd7a2b7d158755ee313bbb242` を Ready for approval と判定。Main は利用者の検証方針見直し依頼に基づき、記載された S0 と影響する S1 の再計画を自動承認した。状態索引と本段落はゲート記録である。

再計画の契機は公式 SARIF Multitool が対応付けを提供する一方、対応済み測定値の数値悪化を判定できず、現行の公式比較のみという品質契約では S1 の比較が Missing となったこと。Main は公式対応付けを維持し、固定サンプルで検証した汎用クエリによる限定的な数値判定を選択した。既存承認は当時の範囲の来歴として保持し、この再計画は独立レビューと新たな承認を要する。

| 層  | ブランチと PR 基点                                            | 基点・先端と状態                                                                                                              |
| --- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| S0  | `feature/unified-viewer-multi-view` → `main`                  | 基点 `dc98b46f6831c392c991700fe262799a984622a0`、PR #381 現行先端 `12cdb6c4f6653d96a2400391afa5e283bbe32110`、必須ゲート Pass |
| S0b | `feature/unified-viewer-multi-view-quality-stability` → S0 ブランチ | 基点 `12cdb6c4f6653d96a2400391afa5e283bbe32110`、先端・PR 未作成、再計画レビュー・承認待ち |
| S1  | `feature/unified-viewer-multi-view-independent` → S0b ブランチ | 旧基点 `12cdb6c4f6653d96a2400391afa5e283bbe32110`、未コミット差分を保全。新基点は S0b PR のゲート通過済み先端、PR 未作成 |
| S2  | `feature/unified-viewer-multi-view-sync` → S1 ブランチ        | S1 の公開済み現行先端を基点に作成、先端・PR 未作成                                                                            |
| S3  | `feature/unified-viewer-multi-view-migration` → S2 ブランチ   | S2 の公開済み現行先端を基点に作成、先端・PR 未作成                                                                            |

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

## S0b — 非決定的な重複測定の限定的な検証契約

**契機・価値:** Qlty 0.645.0 は同一構造グループの最初の位置の行数で全位置の `actual` と閾値判定を行い、順序により未変更グループが 15 → 17 と悪化し得る。公式 NG と生の観測を保持し、実際に同一と証明できる場合だけ数値変動を判定する再利用可能な品質契約を設ける。S0 とその承認・PR・ゲートは変更しない。

**受入条件:** 通常設定の基点・最終の `check` / `smells` 全件公式 SARIF、公式 Multitool の対応付けと新規・悪化判定、`--all`、集約・GitHub・Cloud ゲートは維持する。新規指摘は NG、未分類・曖昧・欠損は Missing。公式の出力・対応・終了状態と従来の NG を削除、書換え、再試行による隠蔽をしない。候補は公式に一意に対応した同じ `qlty:similar-code` の測定値のみとし、重大度や他の指摘には適用しない。両方の通常観測および同一スナップショットの補助観測で、構造ハッシュ、全位置のパス・範囲・個数・各行数、位置を含むファイルの内容ハッシュ、ルール種別・元閾値、実測値が実際の位置の行数に一致することを照合する。各観測の全結果を数え、一意な対応・完全な位置集合と元閾値を決定論的に確認できる対象だけ、行数の選択差として記録する。いずれかが異なる、または示せない場合は従来どおり悪化 NG または Missing であり、推測で合格しない。

**判定の遷移:** 元の公式比較の NG と該当結果・観測は変更せず永久に証跡として残す。更新した品質契約で別途最終ゲートを評価し、補助観測の全群を網羅して、一意に対応した実質的に未変更の group の全位置・ファイルの内容 hash・位置ごとの行数・ルール・元閾値が基点と最終で一致し、両側の公式 `actual` がその群の位置の行数のいずれかであることを証明できる場合に限り、当該数値差を「先頭選択に伴う変動」と明示分類する。この分類は元の NG の消去でも通常公式検査の合格でもない。他に新規・悪化・欠落がなく、集約・必要なゲートも通過した場合に限り、更新後の契約下の最終品質ゲートを Pass とする。補助群の新規または変更で元のいずれかの適用閾値に到達する可能性がある場合は NG、完全性・対応・到達可能性が不明な場合は Missing。閾値未満と証明した補助群も件数と理由を保持する。

**補助観測と停止:** 同一バージョンの公式 Qlty を使い、両スナップショットで通常設定を正確に退避し、補助観測時のみ similar / identical の行数閾値を 1 にする。`qlty config show` の構造化結果を比較し、全言語の実効設定で両ルールが有効かつ閾値 1、その他の設定・nodes threshold・言語設定・フィルター・抑制・transformer・対象選択が同一と機械照合する。言語別設定は全体設定より優先するため、設定表示だけの表層比較で済ませず、各言語・各ルールの実効閾値と元の閾値を解決する。異言語混在 group は最初の位置の言語で元閾値が変わり得るため、全位置の言語と各元閾値を証明し、全候補で一致しない・不明なら Missing。両側の追跡・未追跡・無視された入力、対象パス、内容・設定・依存関係・ツールを観測前後に識別し、通常観測と補助観測の差が閾値設定だけと示す。補助 SARIF の全グループ・全 primary 位置を列挙し、宣言位置数と一意性、通常出力との対応を確認する。出力前の subtree pruning、node threshold、無効化・フィルター・transformer、言語別優先、位置数制限などにより全位置や潜在的な閾値到達グループが確認できない場合は Missing。追加パスや公式の出力されない新たな問題を見落としてはならない。これは検査の代替や閾値・ルールの恒久変更ではない。

**実現性と限定:** Qlty 0.645.0 の executor は閾値判定前に index と subtree pruning を行う。通常・補助で index 対象、nodes threshold、フィルターと構文解析が同一であり、同じ structural hash の全 occurrence が同一の部分木 hash 集合を持つことを、利用する公式バージョンの実装と固定サンプルで確認できる場合に限り、先頭順の違いが pruning を変えないと扱う。衝突や前提が確認できない場合は Missing。`/tmp/qlty-threshold-fixture-{low,high}.sarif` は閾値 1 で 19 / 21 行の両位置を出力し、閾値 20 で出力しない例である。`/tmp/qlty-lang-observe-{low,override}.sarif` と `/tmp/qlty-lang-observe-run-{1..30}.sarif` は言語別優先と反復の限定観測で、全入力の完全性や先頭順の網羅を証明しない。各種 hash とコマンド・終了状態を証跡に収録し、公式ソースと照合して入力固有の適格性を独立レビューする。対象バージョンや観測結果が前提から外れる場合は一般化せず Missing。

設定ファイルは Main が内容・モード・ハッシュを検査対象外に退避し、差分と入力を事前記録して排他的に補助観測する。中断・失敗時も復元し、原本とのバイト列・モード・ハッシュ、作業ツリーの関連差分を照合する。復元または識別に失敗した場合は後続を停止し Main に戻す。通常観測は元設定で行い、補助設定・入力・設定 show・コマンド・終了状態・生出力は別証跡として保持する。独自パーサー・比較プログラムは作らず、既存の汎用クエリを固定サンプルで検証し、元の公式対応を変更しない。再現方法を確定できなければ実装せず Main に戻す。

**正確なパス・境界:** 恒久変更は `docs/specs/validation.md` の品質契約・判定・実行手順のみ。機能計画は `docs/specs/features/unified-viewer-multi-view/TASKS.md`。補助設定は一時的観測のみで恒久変更対象外。実装・テスト・生成物・依存・CI 設定、対象ルールや選択の恒久変更は対象外。恒久文書ゲート: 複数機能に共通する検証上の現行契約であり、責務を持つ既存文書に最小限記録する。Solution Shape は公式ツールと既存汎用クエリを使用し、比較サービスや独自実装を導入しない。

**依存・承認・保全:** 再計画の独立 Ready、Main の承認と S0b ブランチの計画コミットを前提とする。Main は S1 の全追跡・未追跡差分と無関係作業をパス・内容・ハッシュで保全し、S0b の差分と検査入力から分離、損失なく復元できなければ停止する。S0b の完了コミット・PR 公開後、正確な先端の GitHub 必須検査と適用 Cloud ゲート通過を確認し、S1 をその先端に移して旧差分の内容・範囲を照合する。S1 の新基点に対する品質基点・最終比較を含め、製品・テスト・UI・品質の必須検証を再取得し、既存 NG とレビュー指摘を保持する。下流 S2 / S3 は新しい直前 PR の現行先端ゲートに依存する。

**検証・リスク:** Markdown lint、相対リンク・アンカー・構造、`rtk git diff --check`、対象パスと変更面を確認。静的運用シナリオで設定退避・中断・復元失敗、入力不一致、全言語優先、異言語・異閾値、未知ルール、位置切詰め、missing / duplicate / changed group、公式 New、公式検査失敗、集約・Cloud 失敗を検査する。固定サンプルで両位置の順序変更、閾値を跨ぐ行数、未変更の完全一致、位置・内容・hash・個数・重大度の変更、未報告 group、部分木の前提違反、曖昧な対応を検証し、限定クエリの実データ全件数とサンプルの入力・コマンド・版・終了状態・出力を保持する。独立レビューは更新後の品質契約全体と NG の判定遷移、公式判定の保持、補助観測の完全性と誤合格、復元、S1 の差分・証跡を評価する。再利用可能な証跡は `evidence.md` に従い機能終了後も PR からアクセス可能にする。

## S1 — 同一定義の独立調査

**価値:** 既存タブを維持しつつ、同一定義を独立した Unified Viewer として開き並べて調査できる。S2 がなくても、各ビューは既存の単一パネル検索・表示を独立に使用できる。

**受入条件:** ソースエディターから明示的な独立表示コマンドで同一定義の追加パネルを開く。既存 Unified コマンドは標準パネルを再利用する。各パネルは独立検索・選択・表示コンテキストと履歴を持ち、文書更新を受ける。一方の閉鎖・生成失敗・メッセージ失敗が他方を消さない。文書閉鎖・名前変更、非表示・再表示、テーマ変更は既存動作を保つ。異なる定義の隔離、Desktop / Web、最小 VS Code、既存 List / Flow コマンドと Semantic Diff を維持する。

**承認対象の正確な製品パス:** `package.json`、`src/bootstrap/extension/viewerWiring.ts`、`src/presentation/vscode/commands/openPreviewCommand.ts`、`src/presentation/vscode/webview/ViewerFactory.ts`、`src/presentation/vscode/webview/WebviewStore.ts`、`src/presentation/vscode/webview/WebviewMediator.ts`、`src/presentation/vscode/webview/viewerMessageRouting.ts`。新規 `src/presentation/vscode/webview/viewerSessions.ts` はパネル・セッションの識別と所有権を担う。`CHANGELOG.md` は独立表示の利用者向け変更を記録する。

**検証支援パス:** `src/test/suite/viewerFactory.test.ts`、`src/test/suite/viewerWiring.test.ts`、`src/test/suite/viewerMessageRouting.test.ts`、`src/test/suite/webviewMediator.test.ts`、`src/test/suite/openPreviewCommand.test.ts`、`src/test/suite/packageManifest.test.ts`、`src/test/suite/extension.test.ts`、`src/test/suite/webSmoke.ts`、`src/test/ui/extensionTabs.test.ts`、`src/test/support/unifiedViewerWorkbench.ts`、`src/test/support/flowImageDesktopWorkbench.ts`、`src/test/support/flowImageWebSmoke.ts`。

**依存・境界:** S0b 完了とその PR 現行先端ゲート。複製による同期、旧ビュー移行、永続復元は含めない。標準パネルが閉じた場合、次の既存コマンドは標準パネルを新規作成し、独立セッションを標準に昇格させない。生成途中の失敗は生成したパネルと登録のみ取り消す。

**検証:** 単体・ホスト契約の状態遷移と同値分割で標準・独立・異なる URI、複数閉鎖順序、更新、名前変更、登録・通知・破棄失敗を検査。DOM / 実ホストで各パネルの独立操作と非表示復帰を確認。公開前に対象 suite、影響 UI、ビルド・型、Desktop stable / 1.75 と Web の自動ホスト検査、アーキテクチャと品質証跡を共通規則どおり実行。リスクは URI map の置換による古いパネル処分・イベント送信漏れ、標準パネルの誤選択、ホスト API 差。

**再計画後の検証:** S0 の契約に従い、S1 の直前基点と復元済み最終内容について、追跡・未追跡・無視対象の生成入力を含む分析対象全体、各 driver の対象一覧、設定・依存関係・ツール版を照合する。無関係な入力を基点と最終に暗黙混在させない。既存 `/tmp/unified-s1-manifest.json` の結果は入力・網羅性・鮮度が一致すると証明できる範囲だけ再利用し、不足する基点・最終観測と比較を更新する。公式対応付けと全対象の限定クエリ、固定サンプルの証跡を記録し、不明な対応・方向・欠損は Missing、悪化は NG とする。既存の実装レビュー指摘と対応を保持し、影響する再レビューとホストに必要な二人目のレビューを受ける。品質・テスト・UI の過去の Pass は現行入力との照合前に再利用しない。

### S1 実装・検証索引

- 現行基点・品質観測・復元差分の識別情報は `/tmp/unified-s1-manifest.json` の `s0_base_resume` を参照。集約 Pass、公式照合の New 0。smells の実入力は基点 393・最終 394 件で、増分は承認済み新規ファイルのみ。各対象の内容と無視対象の有無、分類クエリの固定サンプルを記録した。旧最終観測は新規ファイルを含まず、その NG は履歴として保持する。完全な入力での 3 観測は 2 回が同値・改善、1 回が未変更ファイル間の類似コード 2 件を 15→17 と判定し、NG は解消していない。現行 `pnpm test` 再試行と UI は Pass。独立レビュー・現行先端 CI は Pending。Ready としない。

- 計画先端は `0759afaf6f9645afe0e83021edd2cd963a20ea23`。計画後の本ファイルの書式変更は Main が実施し、実質的な計画変更ではない。
- 標準パネルと独立パネルを別に保持し、パネル単位で登録・除去する。文書変更の debounce はパネル単位とし、閉鎖・名前変更・テーマ変更は対象の全パネルへ配信する。既存の Webview 内状態、Desktop / Web の境界、テレメトリー契約を保持する。同期や旧ビュー移行は S2 / S3 のまま。
- 変更パスと受入条件の対応、検査ログと内容識別は `/tmp/unified-s1-manifest.json` を参照。S1 の追跡対応は本書末尾の表で維持しており、別の `TRACEABILITY.md` は存在しない。
- 過去の `pnpm test`・UI・品質結果は履歴としてマニフェストに保持する。新基点での品質観測には未解消の NG があり、現行 S1 の品質 Pass として使用しない。
- 独立レビュー指摘に対応し、`extension.test.ts` / `viewerWiring.test.ts` で実配線の複数パネル更新・名前変更、`viewerMessageRouting.test.ts` で送信失敗後の他パネルの生存・更新を検査。Desktop 契約スイートと品質集約は Pass。再レビューと品質比較は未完了。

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
| 独立した同一定義、既存タブ再利用、パネル寿命     | S1    | factory / mediator・実配線更新 / rename・送信失敗、Desktop / Web タブ |
| 明示複製、共有・隔離、競合、更新、個別状態・履歴 | S2    | session 状態遷移、メッセージ、DOM / a11y、複数ホスト                  |
| 旧ビュー同等性、既存入口、Semantic Diff          | S3    | UC 同等性表、diff / 表示契約、Desktop / Web ホスト                    |
| 最低 VS Code、失敗通知、既存操作と互換性         | S1–S3 | 変更面ごとの契約・1.75 / Web・品質と現行 CI                           |
