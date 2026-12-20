<!-- markdownlint-disable MD033 -->

# UC: ユニット一覧の CSV 出力

<a id="uc-export-unit-list-csv"></a>

<a id="goal"></a>

## 目的

表示されたユニット一覧データを、Desktop と Web のホストで内容を変えずに
コピーまたは保存できる CSV テキストに変換する。

<a id="trigger"></a>

## 発生契機

- 利用者がユニット一覧データを CSV としてコピーする。
- 利用者がユニット一覧データを CSV として保存する。

<a id="inputs"></a>

## 入力

- 出力する表示中のユニット一覧の行
- 表示順に並んだ表示中の列定義

<a id="outputs"></a>

## 出力

- クリップボードへのコピーまたは保存が可能な CSV テキスト

<a id="rules"></a>

## 規則

- CSV 生成は Application 向けの安定した行と表示列のメタデータを使用する。
- CSV 出力のロジックはホストのクリップボードと保存の仕組みから独立させる。
- CSV のエスケープは既存の利用者から見た動作を維持する。
- 表示順に従う列順を維持する。
- 出力入力の境界は [アーキテクチャ](../../specs/architecture.md) と [AJS
  文書の正規化](../domain-rules/normalize-ajs-document.md#rules) に従う。
- CSV 出力が利用する行とフィールドの意味は別の動作変更が承認されるまで維持する。
- CSV 出力イベントは
  [テレメトリーの横断要件](../cross-cutting/telemetry.md#exclusions-and-behavior) に従う。

<a id="behavioral-scenarios-gherkin"></a>

## 動作シナリオ（Gherkin）

```gherkin
Feature: ユニット一覧の CSV 出力

Scenario: コピーと保存で同じ CSV ペイロードを生成する
  Given 同一の表示されたユニット一覧の行と表示列
  When コピーと保存操作のために CSV テキストを要求する
  Then 両操作は同じ CSV ペイロードを受け取る

Scenario: 非表示の列を除外する
  Given 非表示列のある表示中のユニット一覧の行
  When CSV テキストを生成する
  Then 非表示列は CSV 出力に含まれない

Scenario: エスケープした値は現在の CSV の動作を維持する
  Given 引用符や複数行の値を含む表示中のユニット一覧の行
  When CSV テキストを生成する
  Then 埋め込まれた引用符と改行が利用者の期待どおりにエスケープされる
```

<a id="acceptance-notes"></a>

## 受入時の注記

- Desktop と Web のビューアーはプラットフォーム固有の保存・コピーの工程前に同じ構造の CSV ペイロードを要求できる。
- 自動回帰テストではエスケープ規則、表示列の動作、Application の行入力の構造を維持する。

<a id="risks-or-edge-cases"></a>

## リスクまたは境界ケース

- 基になるユニットデータが変更されていなくても、列順や表示設定のずれが
  出力ペイロードを変える可能性がある。
