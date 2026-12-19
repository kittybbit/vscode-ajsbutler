<!-- markdownlint-disable MD033 -->

# ドメイン規則: JP1 パラメーターの解釈

<a id="domain-rule-interpret-jp1-parameters"></a>

<a id="purpose"></a>

## 目的

JP1/AJS パラメーターの構文、既定値、継承、実効値、依存関係、
文脈に依存する妥当性について唯一の規範的な契約を提供する。

<a id="applies-when"></a>

## 適用条件

- Application または Presentation の作業手順で、表示、検証、ナビゲーション、
  比較、コマンド生成のためにパラメーターの意味を必要とする場合
- 複数の利用側が同一のパラメーター規則を必要とする場合

<a id="inputs"></a>

## 入力

- 解析または正規化した生のパラメーター値
- 正規化済みのユニット種別、階層、スケジュール、関連パラメーターのコンテキスト
- JP1/Automatic Job Management System 3 Version 13 のパラメーター規則

<a id="outputs"></a>

## 出力

- 実効パラメーター値
- 既定値と継承の結果
- 文脈上の妥当性または不正
- 安定した解釈メタデータと規則 ID

<a id="normative-ownership"></a>

## 規範的な責務

- 本書が共通パラメーターの意味に対する唯一の規範的な責務を担う。
- 利用側のユースケースは解釈結果の利用方法を記述し、
  値や条件を再定義せず規則 ID を参照する。
- JP1/AJS パラメーターの意味を再定義しない場合のみ、利用側独自の表示規則を
  ユースケースに保持できる。
- 新しい共通規則は `JP1-PARAM-<AREA>-<MEANING>-<NUMBER>` 形式の安定した識別子を使用する。

<a id="rules"></a>

## 規則

- JP1/Automatic Job Management System 3 Version 13 Definition File Reference を
  規範的な製品上の根拠とする。
- 実効値はユニット種別、階層、継承、スケジュールのコンテキスト、
  パラメーターの組み合わせに依存することがある。
- 省略した値に既定値を適用するのは文書化されたユニットとパラメーターのコンテキストに限る。
- 解釈によって正規化文書が保持する生の値を上書き、破棄しない。
- マニュアルに沿った意味をビューアー、診断、ホバープロバイダー、アダプター、
  レポートで個別に重複定義しない。

利用側文書の共通化に伴い、具体的な共通規則と安定した ID をここに記録する。
規則 ID は製品上の意味を特定し、表示文言や診断メッセージには依存しない。

<a id="supported-shared-rules"></a>

## 対応する共通規則

### `JP1-PARAM-SCHEDULE-WC-WT-001`

- 適用: ジョブネット定義内の同一スケジュール規則番号に属する `wc` と `wt` の組ごと。
- 生の値: `wc={no|1..999|un}` と
  `wt={no|00:00..47:59|1..2879|un}`。省略時はそれぞれ `no` が既定値となる。
- 実効表示規則: いずれかが省略または `no` の場合は両方の表示値を空にする。
  それ以外では明示された回数と時間が有効となる。
- 実効表示値の組が空の場合も生の値を利用可能にする。
- 根拠: [Command Reference 5.2.4、`wc` と `wt`](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0219.HTM)。

### `JP1-PARAM-WAIT-ETS-DEFAULT-001`

- 適用: ファイル監視（`flwj`、`rflwj`）、実行間隔制御（`tmwj`、`rtmwj`）、
  ログファイル監視（`lfwj`、`rlfwj`）、メール受信監視（`mlwj`、`rmlwj`）、
  メッセージキュー監視（`mqwj`、`rmqwj`）、MSMQ 監視（`mswj`、`rmswj`）、
  Windows イベントログ監視（`ntwj`、`rntwj`）ジョブの `ets`。
- 省略時、実効タイムアウト動作は `kl` となる。
  `{kl|nr|wr|an}` に含まれる明示的な対応値は有効なままとする。
- 他のユニット種別には本規則の既定値を適用しない。
- 根拠: [Command Reference 5.2 定義索引](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0001.HTM)。

### `JP1-PARAM-EVENT-ARRIVAL-DEFAULT-001`

- 適用: JP1 イベント送信ジョブ（`evsj`、`revsj`）。
- 省略時、実効値は `evssv=no`、`evsrt=n`、`evspl=10`、`evsrc=10`。
  明示値は有効なままとする。
- 他のユニット種別には本規則の既定値を適用しない。
- 根拠: [Command Reference 5.2.17、JP1 イベント送信ジョブ定義](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0232.HTM)。

### `JP1-PARAM-FILE-MONITOR-DEFAULT-001`

- 適用: ファイル監視ジョブ（`flwj`、`rflwj`）。
- 省略時、実効値は `flwc=c`、`flco=n`、`flwi=60`。
  明示値は有効なままとする。
- 他のユニット種別には本規則の既定値を適用しない。
- 根拠: [Command Reference 5.2.10、ファイル監視ジョブ定義](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0225.HTM)。

### `JP1-PARAM-INTERVAL-CONTROL-DEFAULT-001`

- 適用: 実行間隔制御ジョブ（`tmwj`、`rtmwj`）。
- 省略時、実効値は `tmitv=10`、`etn=n`。
  明示値は有効なままとする。
- 他のユニット種別には本規則の既定値を適用しない。
- 根拠: [Command Reference 5.2.16、実行間隔制御ジョブ定義](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0231.HTM)。

<a id="diagnostic-interpretation-rules"></a>

## 診断解釈の規則

すべての診断規則 ID の唯一の規範的な本文は
[JP1 診断対象パラメーター](./jp1-diagnostic-parameter-rules.md) に置く。
診断のユースケースはこれらの規則を再定義せず、違反の報告方法を決定する。

<a id="behavioral-scenarios"></a>

## 動作シナリオ

```gherkin
Feature: JP1 パラメーターの解釈

Scenario: パラメーターの解釈は指定された製品バージョンに従う
  Given 生または正規化済みの JP1/AJS パラメーターデータ
  And JP1/AJS3 Version 13 のパラメーター規則
  When パラメーターの解釈を要求する
  Then 結果は JP1/AJS3 Version 13 の意味に従う

Scenario: 複数の共通利用側が一つの解釈結果を再利用する
  Given 複数の利用側で使用されるパラメーター規則
  When 一覧、フロー、ホバー、診断、定義または比較がその規則を必要とする
  Then 各利用側は同じ規範的な解釈を使用する

Scenario: 文脈に依存する規則を明示する
  Given ユニット種別、階層、継承、スケジュールに依存する規則
  When パラメーターを解釈する
  Then 実効値と妥当性に影響するコンテキストが特定される

Scenario: 生の値と実効値を区別できる
  Given 省略、継承、既定値の適用、または文脈上無効となったパラメーター
  When パラメーターを解釈する
  Then 正規化された生の値を利用可能な状態で保持する
  And 実効値に適用される解釈規則を記録する
```

<a id="acceptance-notes"></a>

## 受入時の注記

- 規範的な責務を一元化しても現行の JP1/AJS3 Version 13 の動作は変更しない。
- 将来のマニュアル準拠作業はパラメーター群、利用側、対応製品バージョンを追加する際に
  限定された機能として開始する。

<a id="risks-or-edge-cases"></a>

## リスクまたは境界ケース

- ラッパー固有の簡略な処理はマニュアルの文言に正確に対応しない可能性がある。
- プラットフォーム固有の転送パス解釈、既定値以外の `SCHEDULELIMIT`、
  より広範なパラメーター間の無効化は現時点の対応解釈契約の範囲外とする。
- 安定した規則 ID に UI ラベル、翻訳、実装名を組み込まない。
