<!-- markdownlint-disable MD033 -->

# プルリクエスト

<a id="pull-request"></a>

<a id="summary"></a>

## 概要

<!-- 変更内容を簡潔に記述する -->

<a id="why"></a>

## 理由

<!-- この変更が必要な理由を記述する -->

<a id="layer-impact"></a>

## 影響するレイヤー

- [ ] domain
- [ ] application
- [ ] infrastructure
- [ ] presentation

<a id="vs-code-compatibility"></a>

## VS Code の互換性

- [ ] `engines.vscode` は変更なし
- [ ] 新しい VS Code API を意図的に導入した
- [ ] Web 拡張機能への影響を確認した

<a id="sdd-software-design-document"></a>

## SDD（仕様駆動開発）

- [ ] 関連仕様を更新した
- [ ] 非自明な作業が変更された場合に `TASKS.md` のスライス計画と状態を更新した
- [ ] `TRACEABILITY.md` を更新した、または更新不要と判断した
- [ ] 必要な恒久知識をその責務を持つ文書に反映した
- [ ] 機能完了時に Feature Exit が承認され、選択された機能フォルダーだけを削除した

<!-- スタックの層では機能とスライスへのリンク、層の順序、基点、先端、直前の PR を示す。 -->

<!-- Feature Exit の場合はレビュー済み終了パッチ、承認、検証証跡、
終了コミットをリンクする。各層のマージ結果とコミット識別情報を記録する。
すべての層がマージされた後にのみ CLOSED を記録する。 -->

<a id="validation"></a>

## 検証

- [ ] ビルド
- [ ] 品質・lint
- [ ] テスト
- [ ] Desktop のシナリオ確認
- [ ] 関連する場合は Web のシナリオ確認
- [ ] 本番利用への準備状況をレビューした
- [ ] `docs/specs/README.md` に照らして CHANGELOG の更新要否を評価した

<a id="risks"></a>

## リスク

<!-- 互換性や移行に関する潜在的リスク -->
