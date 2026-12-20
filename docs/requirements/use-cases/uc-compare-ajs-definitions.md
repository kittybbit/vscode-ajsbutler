<!-- markdownlint-disable MD033 -->

# UC: AJS 定義の比較

<a id="uc-compare-ajs-definitions"></a>

<a id="goal"></a>

## 目的

レビュー担当者がアクティブな JP1/AJS3 定義と、選択したファイルまたはその Git リポジトリの
不変の `HEAD` スナップショットを比較し、単一の読み取り専用 Semantic Diff Explorer のセッションで
確認できるようにする。

<a id="trigger"></a>

## 発生契機

- レビュー担当者が JP1/AJS エディターをアクティブにして `JP1/AJS: Compare Definition` を実行する。

<a id="inputs"></a>

## 入力

- 未保存変更を含むアクティブエディターのバッファー（変更後の定義）
- 選択された定義ファイルまたは Git `HEAD` の現行定義

<a id="outputs"></a>

## 出力

- 読み取り専用 Semantic Diff Explorer 内の一つの意味比較
- Explorer の Output 操作による Summary、Full、Audit、JSON の投影
- 利用可能な場合は取得した変更前・変更後のスナップショットへのソースナビゲーション

<a id="rules"></a>

## 規則

- アクティブエディターを入力要求の前に一度読み込む。
- 読み込んだアクティブエディターを変更後の側として保持する。
- ファイル比較は VS Code がデコードした文書を使用する。
- Git 拡張機能がない場合や利用不能な場合でもファイル比較は利用できる。
- Git 比較は組み込み VS Code Git API v1 のみを使用する。
- 現行の `HEAD` コミットを一度取得する。
- Git 比較でインデックスや作業ツリーのデータを代用しない。
- Git はアクティブなパスを先に解決する。
- Git のリネームのフォールバックは文書化された曖昧さのない場合のみ許容する。
- パスが利用不能であることだけでファイルを未追跡と断定しない。
- Git の `Repository.show` がデコード済み・textconv を通した変更前スナップショットを提供する。
- バイナリー、未対応、欠落、サイズ超過のソースは明示的に失敗とする。
- ソースの選択は実行ごとの値とする。
- ソースの選択を永続化しない。
- 新規 Semantic Diff Flow 操作は、同一のソース識別情報と URI
  が引き続き一致するテキストを持つ開いている文書を解決できる場合のみ、取得したソースを使用する。
- 取得済みの文書バージョンが非 null の場合はバージョンも一致する必要がある（null の場合は検査を加えない）。
- 取得データの欠落、一致する開いた文書の欠落、取得済みソースの失効は、新規 Flow 操作で利用不能となる。
- キャンセルでは比較、レポート、Explorer、部分的なソースセッションを作成しない。
- 比較成功時は Explorer を既定で開く。
- コピーと保存の明示操作は [意味差分レポートの表示](uc-present-semantic-diff-report.md#rules) に従う。
- 比較の結果イベントと定義内容、パス、ref、プロバイダーの例外の送信禁止は
  [テレメトリーの横断要件](../cross-cutting/telemetry.md#exclusions-and-behavior) に従う。

<a id="behavioral-scenarios"></a>

## 動作シナリオ

```gherkin
Feature: JP1/AJS 定義の比較

Scenario: ファイル比較は Explorer を開く
  Given JP1/AJS 定義がアクティブ
  When レビュー担当者が定義ファイルを選択する
  Then 一つの比較が Semantic Diff Explorer で開く
  And 変更前と変更後のスナップショットをソースナビゲーションに利用可能なまま保持する

Scenario: Git HEAD と変更のあるアクティブな定義を比較する
  Given アクティブな追跡対象定義に未保存または作業ツリーの変更がある
  When レビュー担当者が Git HEAD を選択する
  Then 変更前は取得された HEAD コミットのデコード済み内容となる
  And 変更後は現行のエディターバッファーとなる
  And インデックスまたは作業ツリーの内容で置き換えない

Scenario: Git が利用できない
  Given 組み込み Git 拡張機能またはリポジトリが利用不能
  When レビュー担当者が Git HEAD を選択する
  Then コマンドはローカライズした利用不能の結果を報告する
  And ファイル比較は次回の実行でも利用できる
```

<a id="acceptance-notes"></a>

## 受入時の注記

- Desktop と Web のホストにとって Git 機能は任意である。
- コマンドは VS Code `^1.75.0` の互換性を維持する。
- Git 実行ファイル、Node 組み込み、`.git` への直接アクセスは必要としない。
