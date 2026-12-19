<!-- markdownlint-disable MD033 -->

# ドメイン規則: AJS コマンドの生成

<a id="domain-rule-generate-ajs-commands"></a>

<a id="purpose"></a>

## 目的

Application 向けの安定した定義コンテキストから、リファレンスに準拠する一つの契約を通じて
JP1/AJS コマンドテキストを生成する。

<a id="applies-when"></a>

## 適用条件

- ユニット定義の表示で選択ユニットまたは範囲のコマンドテキストが必要な場合
- 他の承認済みの作業手順で同じコマンドの意味が必要な場合

<a id="inputs"></a>

## 入力

- 選択ユニットまたは範囲の識別情報
- 正規化済みまたは同等の Application 向けの定義データ
- JP1/Automatic Job Management System 3 Version 13 のコマンド規則

<a id="outputs"></a>

## 出力

- 生成された `ajs` コマンドテキスト
- 利用者が対応オプションを選択できる表示面向けの構造化コマンドオプション定義

<a id="rules"></a>

## 規則

- 生成コマンドの動作の規範的な根拠は JP1/Automatic Job Management System 3
  Version 13 Command Reference とする。
- 生成は Application 向けの安定したデータに依存し、ビューの状態やダイアログの構築に依存しない。
- コマンドオプションのラベルと説明には安定したテキストキーを使用し、
  ローカライズによってコマンドの意味が変わらないようにする。
- 対応言語のマニュアル URL が判明している場合、コマンドのリファレンスリンクは
  使用中の UI 言語に従う。
- 独立した利用者起点のコマンド作業手順が導入・承認されるまでは、
  コマンド生成を共通ドメイン機能とする。

<a id="behavioral-scenarios"></a>

## 動作シナリオ

```gherkin
Feature: AJS コマンドの生成

Scenario: 選択範囲からコマンドテキストを生成する
  Given 選択された JP1/AJS ユニットまたは範囲
  And その文脈に関する安定した定義データ
  When コマンドテキストを生成する
  Then 選択範囲の JP1/AJS コマンドテキストが返る

Scenario: 既定のコマンドテキストを維持する
  Given 既存の ajsshow と ajsprint の動作が対応する選択範囲
  When コマンドテキストを生成する
  Then 既定の ajsshow と ajsprint のコマンドテキストは変わらない

Scenario: 表示側が構造化コマンドオプションを受け取る
  Given 選択範囲に対応するコマンドオプション
  When コマンドオプション定義を要求する
  Then ビュー固有の状態を含まない構造化オプション定義が返る
```

<a id="acceptance-notes"></a>

## 受入時の注記

- コマンドの動作はビューアーのダイアログから独立して検証できる。
- ユニット定義表示と今後承認される利用側は同一のコマンド契約を使用する。

<a id="risks-or-edge-cases"></a>

## リスクまたは境界ケース

- コマンドによっては既存の Application データにないコンテキストを必要とする。
- コマンドオプションはプラットフォームや配置モードで異なることがある。
- 対応するコマンドの拡大には明示的な互換性レビューが必要となる。
