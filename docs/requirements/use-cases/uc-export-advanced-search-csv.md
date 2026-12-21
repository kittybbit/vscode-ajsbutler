<!-- markdownlint-disable MD033 -->

# UC: 詳細検索結果の CSV 保存

<a id="uc-export-advanced-search-csv"></a>

<a id="goal"></a>

## 目的

Unified Viewer の詳細検索で一致したユニットを CSV ファイルに保存する。

<a id="trigger"></a>

## 発生契機

利用者が一覧またはフローモードで詳細検索結果の保存を選択する。

<a id="inputs"></a>

## 入力

[詳細検索](uc-navigate-between-unit-list-and-flow-graph.md#advanced-search) の最新の完了結果。

<a id="outputs"></a>

## 出力

UTF-8 の CSV ファイル。

<a id="rules"></a>

## 規則

- 最新の詳細検索が正常に完了し、1件以上の一致がある場合に保存を選択できる。
- 保存選択時の結果を固定し、その後の検索編集で置換しない。
- 一致したすべてのユニットを定義の先行順で一度ずつ出力する。
- 出力は表示モード、表示列、表示順、選択、フィルター、フローの表示範囲から独立する。
- 列は `Index`、`Unit Name`、`Absolute Path`、`Unit Type` の順に固定する。
- CSV の引用符・改行処理は [一覧 CSV](uc-export-unit-list-csv.md#rules) の規則に従う。
- ユニット名・絶対パスの先頭に `=`、`+`、`-`、`@`、タブ、CR、LF がある場合は引用処理前にアポストロフィを付ける。
- 前置空白を除いた先頭が上記の対象である場合にもアポストロフィを付ける。
- 検索文字列とパラメーター値は出力しない。
- UTF-8 で4 MiBを超える場合は CSV を構築する前に拒否し通知する。
- 制限超過時はホストへの保存要求を送信しない。
- ファイルの保存には利用者による保存先の選択を必要とする。
- テレメトリーは [横断要件](../cross-cutting/telemetry.md#exclusions-and-behavior) に従う。
