<!-- markdownlint-disable MD033 -->

# ロードマップ

<a id="roadmap"></a>

このロードマップは、未完了のリポジトリ全体の将来作業と、
各項目の計画を有意義に開始できる条件のみを記載する。

<a id="product-decisions"></a>

## 製品に関する判断

<a id="webapi-import-beta-exit"></a>

### WebAPI インポートのベータ終了

- 開始条件: 実際の JP1/AJS3 WebAPI 環境で利用可能なスモーク検証の証跡と、
  十分な利用者フィードバックが得られている。
- 責務を持つ機能で製品とバージョンの文脈、検証シナリオ、観測結果、ホストの制約、
  `searchTarget=DEFINITION` の十分性を記録した後に、提供済みの読み取り専用
  インポートがベータ版を終了できるか判断する。
- より広範な WebAPI の動作はこの判断の対象外とする。

<a id="verification-follow-ups"></a>

## 検証に関する今後の作業

<a id="repository-wide-test-pyramid-audit"></a>

### リポジトリ全体のテストピラミッド監査

- 担当: Main および次の承認済み整理スライスの責務を持つ機能。
- 開始条件: 非 UI の CI とローカル UI の境界が確立されている。
- 観測可能な契約、入力、アサーションに基づいて、テストと支援要素の全在庫を監査する。
  残す網羅性または契約ではない根拠が記録された場合のみ、冗長なケースと孤立した支援要素を削除する。
  個別に異なる JP1/AJS、プライバシー、互換性、ホストの動作を維持する。
- PR #366 を再開するとき、Phase 4 のテストの重複を再評価する。削除は責務を持つ機能で
  計画し、独立レビューと証跡のゲートを維持する。
- リポジトリ全体の処置と変更前後のピラミッドの証跡を独立レビューし、
  承認された削減をすべて検証した時点で完了とする。

<a id="webapi-generated-fixture-reproducibility"></a>

### WebAPI の生成フィクスチャの再現性

- 担当: 既存の WebAPI の保守担当者。
- 範囲: `src/test/fixtures/webapi/generated/jp1Ajs3WebApi.prism.generated.yaml` の再現性を確認する。
- 完了条件: `pnpm run openapi:check` の終了コードが 0 で、フィクスチャがジェネレーター
  の出力と厳密に一致する。実行コードやジェネレーターの変更を前提としない。
