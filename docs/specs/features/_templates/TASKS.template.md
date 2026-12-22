<!-- markdownlint-disable MD033 -->

# 機能タスク: {{Feature name}}

<a id="agent-brief"></a>

## エージェントへの要点

- 目的: {{intended observable result and slice acceptance reference}}
- 作業中または承認済みのスライス: {{slice and lifecycle state}}
- 判断の文脈: {{relevant SPECS/TASKS sections for the approved scope,
  behavior contract and reusable evidence; add supporting sections only as needed}}
- 検証: 以下の作業中スライスの検査を使用する。
- 制約・次の判断: {{scope boundary and next gate}}

<a id="current-state"></a>

## 現在の状態

- ライフサイクル状態: {{state from the SDD Lifecycle State Contract}}
- 次の判断・作業不能の理由: {{next gate or missing decision; none if absent}}
- ゲートの証跡: {{review verdict and identity, approval and commit references}}

[ライフサイクル状態契約](../../README.md#lifecycle-state-contract)を適用する。

<a id="native-stack-references"></a>

## 標準スタックの参照

- 機能の PR・対象: {{ordered slice PR references and target branch}}
- 最終機能の識別情報: {{complete head and closure patch reference}}
- Feature Exit の引き継ぎ: {{durable edits, exact feature-document removal paths,
  and approval/review/validation references for the top-layer PR}}

[標準スタック](../../README.md#github-standard-stacked-pull-requests)を適用する。
既存計画に参照情報として保持し、スタック用の別の状態を作成しない。
終了とマージの結果は最上層の PR に記録する。

<a id="human-approval"></a>

## 承認索引

- 方式・来歴: {{automatic independent review or explicitly required human approval; reference}}
- ゲート: {{review verdict, reviewed identity, decision and commit reference}}
- 境界: {{exact approved slice and product/validation-support paths}}

[承認方式](../../README.md#human-approval)と
[承認付きコミットポリシー](../../README.md#approval-gated-commit-policy)を適用する。

<a id="implementation-slices"></a>

## 実装スライス

### スライス 1: {{slice name}}

- ライフサイクル状態: {{substantiated slice state from the Lifecycle State Contract}}
- 範囲と価値: {{cohesive change and user/domain value}}
- 受入条件: {{observable or reviewable result}}
- 依存関係・リスク・停止条件: {{only material items}}
- スタックの層: {{order, PR URL/publication update, target and predecessor
  branches, base and current PR-head identities}}
- テスト計画: {{対象、階層、手法、実行範囲、選択理由。対象外の場合は理由}}
- 検証選択: {{local checks, CI-covered contracts, reasons and predecessor gate reference}}
- 本番利用への準備状況: {{relevant failure, JP1/AJS, input-size,
  desktop/web/VS Code, and documentation impact}}
- 承認境界: {{concrete product and validation-support paths; excluded work}}

<a id="validation-index"></a>

#### 検証の索引

- 識別情報・結果: {{validated content reference; Pass, Not Applicable with
  reason, Pending for post-publication gates, Missing, or Failed}}
- 網羅性: {{changed surfaces, required checks and coverage; omitted checks
  with non-applicability reasons, never reported as Pass}}
- 共通マニフェスト: {{single reference including baseline/final, local and exact-head CI,
  reuse and invalidation}}
- レビュー・承認・コミット: {{exact patch and gate evidence references;
  sole commit executor under the core policy}}
- 限定改訂（該当時のみ）: {{reason, expected result before/after, exact paths,
  selected validation, review reference}}
- 不足する事実・更新または例外: {{decision-relevant reason/reference;
  omit when absent}}

[テスト戦略](../../validation.md#test-organization-and-repair)、
[変更面の検証](../../validation.md#validation-by-changed-surface)、
[証跡の契約](../../evidence.md#evidence-contract)と
[修正ループ](../../validation.md#correction-loop-for-deterministic-failures)を適用する。

<a id="solution-shape-when-material"></a>

#### Solution Shape（重要な場合）

- 判断・契約・依存関係・テストの所有者とパッケージまたはレイヤー
- 重要な抽象化と境界の価値、既存の機能、独自実装で補う不足の理由
- 公開名、契約、依存方向、および該当するテスト
- 自動アーキテクチャ検査の証跡とレビュー担当者の判断
- 再計画の契機の確認（責務、契約、既存機能・独自実装の選択、抽象化、変更面、
  重要なリスク、新たな判断を必要とする検証の要件・網羅性・戦略、承認境界）

重要な場合は [Solution Shape](../../architecture.md#solution-shape) を適用する。
独立してレビュー可能なスライスごとに一つの節を使用する。終了の結果は
[Feature Exit レビュー出力](../../README.md#feature-exit-review-output)に従って記録する。
