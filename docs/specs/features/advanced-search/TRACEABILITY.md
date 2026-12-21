# 要求追跡表：詳細検索

<!-- markdownlint-disable MD013 MD060 -->

| 要求                                                                                     | スライス | テスト・検証                                                                                                                                          |
| ---------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [AS-1](SPECS.md#as-1-field-and-compound-search) フィールド、三値、条件組み合わせ、順序   | 1        | `searchAdvancedDefinitionUnits.test.ts`、`runAdvancedViewerSearch.test.ts` の検索・候補・停止・取消・境界。                                           |
| AS-1 両モードの結果、焦点、遅延・更新、フィルター、通常 CSV                              | 1        | 旧 `unifiedViewerIntegration.test.tsx` と `unifiedViewerWorkbench.ts` の検証済み回帰。現行 UI 統合ファイルは src/test/ui に移動済み。                 |
| [AS-2](SPECS.md#as-2-definition-presence-and-effective-origins) 宣言と由来、適用性、三値 | 2        | `advancedSearchParameterFacts.test.ts`、`searchAdvancedDefinitionUnits.test.ts`。型・解析親子関係、引用、既定、継承、欠落、不正、既存診断と意味差分。 |
| AS-2 演算子・結果表示                                                                    | 2        | ローカル `unifiedViewerIntegration.test.tsx` の DOM。                                                                                                 |
| [AS-3](SPECS.md#as-3-query-reuse) 保存名前とデータ境界、競合、失敗                       | 3        | `advancedSearchProfiles.test.ts`、`advancedSearchProfileStore.test.ts`、既存メッセージ・routing・wiring テスト。                                      |
| AS-3 呼出し、履歴、再評価、失敗時表示                                                    | 3        | ローカル `unifiedViewerIntegration.test.tsx` の状態遷移と DOM。永続契約は workspace ストア再生成で確認。                                              |
| [AS-4](SPECS.md#as-4-csv-of-search-results) 形式、UTF-8境界、引用・数式対策              | 4        | `exportUnitListCsv.test.ts`、`exportAdvancedSearchCsv.test.ts`。                                                                                      |
| AS-4 両モードの保存、失効・0件、通常出力の表示フィルター                                 | 4        | ローカル `unifiedViewerIntegration.test.tsx` の決定論的 SAVE・Copy ペイロード。                                                                       |
| [互換性](SPECS.md#compatibility-and-non-goals) とデータ保護                              | 1–4      | 現行非 UI ホスト、ビルド、アーキテクチャ、型、テレメトリー契約。                                                                                      |

<!-- markdownlint-enable MD013 MD060 -->

## スライス1の既存証跡

解析済みグループの回帰は先行パッチの P2 焦点指摘を再現し、修正版で成功した。
自動 Flow 結果はグループ選択・範囲・検索フォームの焦点を保持し、
明示操作はツリーに焦点を置く。420px の Desktop stable・最低版・Web の
パッケージ済み操作、非表示対象の通知、フィルター on/off の通常 CSV も検証した。
[スライス1の記録](TASKS.md#slice-1-field-and-compound-search) は当時の構成段階6件の成功、
中断実行4件とレビュー・識別情報を索引化する。

[Verify 修正履歴](TASKS.md#layer-1-verify-follow-up) は measure のみを消去する範囲、
1,086ケースとパッケージ済み workbench、マーク・時計・observer・失敗伝播の probe、
警告1件から0件への変化、品質証跡を保持する。
現行 PR #372 の正確な先端の必須チェックは成功済み。
旧証跡と新 SDD に適合させた残スライスの証跡を区別する。

## スライス2の実装証跡

- AS-2 の宣言有無・型と祖先の適用性・由来・否定条件・引用復号を Domain と Application の
  受入ケースで検証した。共有判定に依存する既存診断・意味差分の回帰も成功した。
- 有限の演算子選択、宣言なし・既定由来の結果表示はローカル DOM の追加ケースで成功した。
  AS-1 の走査ステップ・結果順序・焦点・通常 CSV の既存検査を再利用した。
- [スライス2の記録](TASKS.md#slice-2-implementation-evidence) が基点、検証済み製品差分、
  公式 SARIF・非 UI ホスト・UI の結果、修正ループと現行レビューゲートを索引化する。

## スライス3の実装証跡

- AS-3 の版・境界値・重複・容量・無効データ、現在の workspace のみの再生成と複数パネルによる
  直列更新、保存失敗・再試行、応答相関・破棄済み除外・有限エラー通知を非 UI 契約で検証した。
- 名前付き検索の保存・呼出し・明示上書き・削除、履歴の重複除外・クリア、現定義再評価、
  遅延応答と失敗表示をローカル DOM で検証した。20件上限は純粋な履歴更新の境界テストで確認した。
- [スライス3の記録](TASKS.md#slice-3-implementation-evidence) が基点、検証済み製品差分、
  公式 SARIF・非 UI ホスト・ローカル UI、再利用した証跡と現行レビューゲートを索引化する。
- 独立レビューのP2修正で、実際の Memento と同じ失敗前メモリー更新を再現し、
  確認済み一覧保持と上書き・削除再試行を検証した。
  Unicode小文字化の境界、保存再読込・再評価・履歴同値を検証した。
  修正後の非 UI 全構成と影響 DOM、品質比較は
  [スライス3修正証跡](/private/tmp/ajs-as3-repair-evidence/manifest.md) を参照。

## スライス4の実装証跡

- AS-4 の固定列と定義先行順、型、引用・複数行、数式状セル、多バイト値と正確な4 MiB境界、
  構築前拒否、最新完全結果の版・世代条件を Application の決定論的な検査で確認した。
- ローカル DOM で両モードの同一保存ペイロード、通常一覧の一致フィルター・表示列・ソートとの独立、
  保存後の編集、失効・無効・0件・利用不能の拒否、上限超過時の通知と未送信を確認した。
- [スライス4の記録](TASKS.md#slice-4-implementation-evidence) が基点、最終差分、
  非 UI ホスト、影響 DOM、公式 SARIF とレビュー・承認ゲートを索引化する。

## スライス5の追跡

- AS-5 の日英切替ラベル、開閉状態通知、通常検索への復帰、
  最近・保存済み検索の空選択時ラベル配置・名前・選択・クリアは既存の
  `src/test/ui/unifiedViewerIntegration.test.tsx` の影響する2ケースを拡張して検証する。
  型、翻訳対応、ビルド、品質の証跡を TASKS に索引化する。
- AS-5 の開閉名変更と既存狭幅・Flow の操作契約は
  `src/test/support/unifiedViewerWorkbench.ts` の
  `exerciseNarrowAdvancedSearch` と
  `exerciseAdvancedFlowGroupFocus` を既存 Desktop stable・最低1.75.0・Chromium Web の
  packaged workbench 構成段階で確認する。キーボード・クリック操作、焦点、閉鎖を保持する。
- 修正後は上記3構成段階と型検査が成功した。変更のない関連入力を確認し、
  修正前の DOM 2件・ビルド・日英対応の成功記録を再利用した。
  [スライス5の記録](TASKS.md#slice-5-implementation-evidence) が最終差分と検証を索引化する。
