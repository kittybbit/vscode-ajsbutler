<!-- markdownlint-disable MD033 -->

# UC: パラメーターホバーの表示

<a id="uc-show-parameter-hover"></a>

<a id="goal"></a>

## 目的

利用者が認識可能なトークンにカーソルを合わせたとき、
ローカライズされた JP1/AJS の構文とパラメーターの意味を表示する。

<a id="trigger"></a>

## 発生契機

- 利用者が JP1/AJS トークンのホバー情報を要求する。

<a id="inputs"></a>

## 入力

- ホバーしたトークンとその定義のコンテキスト
- 現在のエディター言語

<a id="outputs"></a>

## 出力

- シンボルとローカライズした構文を含む Application 向けのホバー内容

<a id="rules"></a>

## 規則

- ホバーの Application 出力は [アーキテクチャ](../../specs/architecture.md)
  のホスト非依存境界に従い、`vscode.Hover`、`vscode.Range`、`vscode.MarkdownString` を含めない。
- VS Code アダプターが Application のホバー内容をエディターのオブジェクトに対応付ける。
- 既存の認識可能なトークンの構文内容を維持する。
- ローカライズした内容はホストが提供する現在のエディター言語を使用する。
- 現行ホバーは `JP1-PARAM-*` の規則 ID に依存しない。
- 現行ホバーは実効値、既定値、範囲、依存関係、文脈上の妥当性を返さない。
- Desktop と Web のエントリーポイントは同じホバー判断を共有する。

<a id="behavioral-scenarios"></a>

## 動作シナリオ

```gherkin
Feature: パラメーターホバーの表示

Scenario: 認識可能なパラメーターは構文情報を返す
  Given 認識可能なパラメータートークンを含む JP1/AJS 定義
  When そのトークンのホバー情報を要求する
  Then Application 向けのホバー内容に既存の構文情報が含まれる

Scenario: ホバー内容はエディター言語に従う
  Given 対応するエディター言語
  When ホバー情報を要求する
  Then 返される内容はそのローカライズコンテキストを使用する

Scenario: Application のホバーはホスト非依存である
  Given 認識可能なトークンのホバー内容
  When Application の出力を生成する
  Then VS Code API オブジェクトは生成しない
```

<a id="risks-or-edge-cases"></a>

## リスクまたは境界ケース

- 未知のトークンにはホバー内容がないことがある。
- ローカライズの欠落または未対応時は既存のホスト動作に従ってフォールバックする。
- 将来の意味的なホバー内容の追加では、該当するドメイン規則 ID への明示的な依存が必要となる。
