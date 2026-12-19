<!-- markdownlint-disable MD033 -->

# ユースケース

<a id="use-cases"></a>

このディレクトリはリポジトリ全体のユースケース要求事項を格納する。

記述する動作が、モジュール、アダプター、ファイル配置をリファクタリングしても
有効な安定した製品または Application のユースケースである場合に使用する。

現在の利用者・Application のユースケースは動作領域別に分類する。

定義取得

- WebAPI による AJS 定義のインポート

ビューアーと出力の動作

- ユニット一覧の表示
- フローグラフの構築
- フローグラフの探索
- ユニット定義の表示
- ユニット一覧の CSV 出力
- AJS 定義の診断
- パラメーターホバーの表示
- ユニット一覧とフローグラフの間の移動

比較とレポート

- 意味差分の構築
- AJS 定義の比較
- 意味差分レポートの表示

共通の JP1/AJS の意味は [`domain-rules/`](../domain-rules/README.md)、
プライバシー、品質、運用ポリシーは [`cross-cutting/`](../cross-cutting/README.md) に置く。
将来の設計判断は `docs/specs/roadmap.md` または範囲を限定した機能仕様書に置く。
タスクログや実装メモは `docs/specs/` に置く。

<a id="how-to-use-it"></a>

## 利用方法

1. `_template.md` から開始する。
2. ユースケースごとに `uc-explore-flow-graph.md` のようなハイフン区切りの
   `uc-*.md` ファイルを一つ作成または更新する。
3. 発生契機、入力、出力、規則、受入時の注記の観点でユースケースを記述する。
4. UI フレームワーク、VS Code アダプターの詳細、ファイル単位のリファクタリング手順は、
   動作契約の一部となる場合を除きユースケースに含めない。
5. Gherkin シナリオは動作契約を明確にする場合のみ使用する。
   `Rules`（規則）は不変条件に用い、同じシナリオを単に繰り返す `Acceptance Notes`
   （受入時の注記）は削除する。
6. 実装を変更しても動作契約が変わらない場合は `docs/specs/` を更新し、
   ユースケースファイルを維持する。
7. 実際の動作契約が変わる場合はユースケースファイルを最初に更新し、
   機能仕様、機能タスク、テスト、コードを整合させる。

<a id="relationship-to-docsspecs"></a>

## `docs/specs/` との関係

- `docs/requirements/use-cases/`
  リポジトリ全体の動作契約。
- `docs/requirements/domain-rules/`
  複数のユースケースが利用する共通の規範的な JP1/AJS の意味。
- `docs/requirements/cross-cutting/`
  恒久的な品質、プライバシー、運用の要求事項。
- `docs/specs/features/<feature>/SPECS.md`
  機能固有の実装要件と境界の判断。
- `docs/specs/features/<feature>/TASKS.md`
  機能実装スライスの計画、承認状態、検証、リスク、終了準備。
- `docs/specs/features/<feature>/TRACEABILITY.md`
  必要な場合のユースケース・要求事項から `SPECS.md`、実装スライス、テスト・検証への対応。
- `docs/specs/roadmap.md`
  リポジトリ全体の未完了の将来作業と開始条件。

<a id="decision-rule"></a>

## 判断規則

次の二つの質問で判断する。

1. コード構造が変わっても維持する必要のある、利用者または Application が観測可能な
   動作を記述しているか。該当する場合はユースケースファイルに置く。
2. 現在のブランチで変更をどのように実装、順序付け、検証するかを記述しているか。
   該当する場合は選択機能の `TASKS.md` に置く。
   対象機能は `docs/specs/README.md` に従って解決し、
   継承機能フォルダーの存在だけから作業中機能とみなさない。

利用者が開始する作業手順ではなく共通ドメインの意味である場合は `domain-rules/` に置く。
品質、プライバシー、セキュリティ、運用ポリシーとして複数の作業手順を制約する場合は
`cross-cutting/` に置く。
