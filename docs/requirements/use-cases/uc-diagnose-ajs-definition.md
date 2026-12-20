<!-- markdownlint-disable MD033 -->

# UC: AJS 定義の診断

<a id="uc-diagnose-ajs-definition"></a>

<a id="goal"></a>

## 目的

開いた定義の構文違反と対応済み JP1/AJS の意味上の違反を継続的に特定し、
正確でホスト非依存の診断情報を提供する。

<a id="trigger"></a>

## 発生契機

- JP1/AJS 文書が開かれるか変更される。

<a id="inputs"></a>

## 入力

- 生の JP1/AJS 文書テキスト
- 構文が妥当な場合は正規化されたパラメーターの証跡とソース位置

<a id="outputs"></a>

## 出力

- Application 向けの診断重大度、メッセージ、ソース位置
- 不正なソーステキストの構文診断
- 対応済みパラメーター規則違反の意味的な診断

<a id="rules"></a>

## 規則

- 診断の Application 出力は [アーキテクチャ](../../specs/architecture.md)
  のホスト非依存境界に従い、`vscode.Diagnostic` や `vscode.Range` を含めない。
- VS Code アダプターが Application の診断をエディターのオブジェクトに対応付ける。
- 既存のパーサー構文メッセージを保持する。
- 意味的な診断で用いる正規化パラメーターとソース位置は [AJS
  文書の正規化](../domain-rules/normalize-ajs-document.md#rules) に従う。
- 意味的な診断は生のパーサーオブジェクトを書き換えない。
- JP1/AJS の共通の意味は [JP1 パラメーターの解釈](../domain-rules/interpret-jp1-parameters.md)
  を根拠とする。
- 対応する各意味診断は、その契約の安定した `JP1-PARAM-*` 規則 ID を参照する。
- 診断の座標は行を 1 起点、列を 0 起点とする。
- 診断の長さは現在のパラメーターキーまたはパーサーのフォールバック範囲を保持する。
- ホストアダプターがエディターに必要な座標規約に変換する。
- Desktop と Web のエントリーポイントは同じ診断判断を共有する。

<a id="consumed-domain-rules"></a>

## 利用するドメイン規則

- `JP1-PARAM-FILE-MONITOR-CONDITION-001`
- `JP1-PARAM-FILE-MONITOR-OUTPUT-001`
- `JP1-PARAM-RETRY-ABR-DEPENDENCY-001`
- `JP1-PARAM-JOB-END-RANGE-001`
- `JP1-PARAM-JOB-END-THRESHOLD-001`
- `JP1-PARAM-SCHEDULE-RANGE-001`
- `JP1-PARAM-SCHEDULE-WEEKLY-DAY-001`
- `JP1-PARAM-SCHEDULE-START-DATE-001`
- `JP1-PARAM-EVENT-ARRIVAL-HOST-001`
- `JP1-PARAM-EVENT-ARRIVAL-RANGE-001`
- `JP1-PARAM-EVENT-SEND-ID-RANGE-001`
- `JP1-PARAM-EVENT-RECEIVE-SCOPE-001`
- `JP1-PARAM-EVENT-RECEIVE-FORMAT-001`
- `JP1-PARAM-EVENT-RECEIVE-NUMERIC-ID-001`
- `JP1-PARAM-EVENT-RECEIVE-FILTER-001`
- `JP1-PARAM-EVENT-RECEIVE-TIMEOUT-001`
- `JP1-PARAM-EVENT-HOST-LENGTH-001`
- `JP1-PARAM-WAIT-ETS-VALUE-001`
- `JP1-PARAM-WAIT-FD-CONTEXT-001`
- `JP1-PARAM-INTERVAL-CONTROL-RANGE-001`
- `JP1-PARAM-INTERVAL-CONTROL-END-CONTEXT-001`
- `JP1-PARAM-STRING-FAMILY-CONSTRAINT-001`
- `JP1-PARAM-TRANSFER-FILE-FORM-001`
- `JP1-PARAM-TRANSFER-FILE-PATH-001`
- `JP1-PARAM-STRING-MACRO-ALLOWANCE-001`

<a id="behavioral-scenarios"></a>

## 動作シナリオ

```gherkin
Feature: AJS 定義の診断

Scenario: 不正な構文から診断を生成する
  Given 不正な構文を含む JP1/AJS 定義
  When 診断を評価する
  Then Application 向けの構文診断が返る

Scenario: 対応済みの意味違反から対象限定の診断を生成する
  Given 構文が妥当な JP1/AJS 定義
  And パラメーターが対応済みの JP1-PARAM 規則に違反する
  When 診断を評価する
  Then 診断はその意味違反を特定する
  And 正規化パラメーターとソース位置の証跡は下流の利用側が利用可能な状態に保たれる

Scenario: 許可された明示形式で誤検知を発生させない
  Given パラメーター規則により認められたマクロ変数または正規表現の形式
  When 診断を評価する
  Then 許可形式を使用していることだけでは値を拒否しない

Scenario: Application の診断はホスト非依存である
  Given 構文または意味的な診断
  When Application 出力を生成する
  Then VS Code API オブジェクトは生成しない
```

<a id="supported-semantic-rule-families"></a>

## 対応する意味規則の種類

診断は共通パラメーター契約の「診断解釈の規則」（`Diagnostic Interpretation Rules`）に
記載され、上記で列挙した規則 ID を対象とする。以下を含む。

- ファイル監視の条件と出力の依存関係
- 自動リトライの依存関係、範囲、しきい値の順序
- スケジュール範囲、週単位の日の組み合わせ、開始日の制限
- JP1 イベント送受信の形式、範囲、フィルター、依存関係
- 待ち合わせ・実行間隔の値と起動条件の制約
- ファイル名形式、ホスト名形式、転送ファイル、マクロ変数、正規表現の形式

<a id="acceptance-notes"></a>

## 受入時の注記

- 対応済み診断規則 ID のすべての違反を報告する。
- 診断報告により正規化パラメーターやソース位置の証跡を変更しない。
- 診断の対応範囲と除外は [JP1
  診断パラメーター規則](../domain-rules/jp1-diagnostic-parameter-rules.md#exclusions)
  に従う。

<a id="risks-or-edge-cases"></a>

## リスクまたは境界ケース

- 不正確なソース位置は誤ったパラメーターを強調表示する可能性がある。
- 大規模または不正な定義について、部分的な結果を完全な診断として表示しない。
- 診断テキストにパラメーターの意味の規範的な定義を重複させない。
