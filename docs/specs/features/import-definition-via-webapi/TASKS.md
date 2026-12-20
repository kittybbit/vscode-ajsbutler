# TASKS: import-definition-via-webapi

<!-- markdownlint-disable MD033 -->

<a id="agent-brief"></a>

## エージェントへの要点

- 目的: 提供済み WebAPI ベータ版の実環境証跡を記録する。
- 状態: Blocked。利用可能な JP1/AJS3 WebAPI 環境または証跡がない。
- 制約: ベータ版と読み取り専用の範囲を保持する。
  生成モックを実環境のスモーク証跡として扱わず、この証跡記録タスクで
  実行コード、テスト、生成物、設定を編集しない。
- 次の作業: スモーク結果と十分な利用者フィードバックを記録してベータ終了を評価する。
  広範な実装やベータ終了の実装には新たな承認が必要となる。

<a id="current-task"></a>

## 現在のタスク

- 状態: Blocked
- 範囲: 提供済みの読み取り専用 Desktop インポートのベータ版を実環境でスモーク検証した記録を作成する。
- 受入条件: 製品・バージョン、シナリオ、観測結果、ホストの制限、
  `searchTarget=DEFINITION` による属性が十分かを記録する。ベータ表示と現在の範囲を保持する。
- 検証: 実環境スモークの証跡を取得し、証跡文書の変更は
  [変更面ごとの検証](../../validation.md#validation-by-changed-surface) に従う。

<a id="human-approval"></a>

## 人による承認

- Status: Pending

<a id="progress"></a>

## 進捗

- 完了（Done）: 対応する読み取り専用エンドポイント、OpenAPI 契約、
  生成物、Application ポート、Desktop アダプターの処理を記録する。
- 作業不能（Blocked）: 実環境スモーク検証。利用可能な環境または証跡がない。
- 保留（Pending）: ベータ終了を評価するために十分な利用者フィードバックを記録する。
  ベータ終了やより広範な WebAPI 実装前に新たな承認を取得する。

<a id="follow-up"></a>

## 今後の作業

`rtk pnpm run openapi:check` が報告した古いコミット済み Prism 成果物を修正する前に、
Replanning モードで限定した生成物の再現性スライスを定義しレビューする。
本記録は当該作業を承認せず、作業不能の実環境証跡タスクを変更しない。
