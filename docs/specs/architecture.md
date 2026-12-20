<!-- markdownlint-disable MD033 -->

# アーキテクチャ

<a id="architecture"></a>

<a id="architectural-baseline"></a>

## アーキテクチャの基本構造

リポジトリは全本番コードにドメイン駆動設計とクリーンアーキテクチャの境界を適用する。
アーキテクチャ依存テストは規則カタログ全体を例外なしで強制する。

パーサー、ユニット一覧、フローグラフ、CSV 出力、ユニット定義、診断、ホバー、
ナビゲーション、WebAPI インポート、意味差分・レポート、テレメトリーの
各作業手順で動作の互換性を維持する。

<a id="source-layout"></a>

## ソースの配置

- `src/domain`
  正規化 JP1/AJS モデル、値、再利用可能なビジネス規則を担う。
- `src/application`
  ホスト非依存のユースケース、ポート、DTO、ビューモデル投影を担う。
- `src/infrastructure`
  パーサー、WebAPI、ローカライズ資源、テレメトリーのアダプターを実装する。
- `src/presentation/vscode`
  Application の結果とコマンドを VS Code ホスト API に対応付ける。
- `src/presentation/webview`
  React とブラウザー側の UI ライブラリーでテーブルやフローの DTO を描画する。
- `src/bootstrap`
  拡張機能の構成、機能選択、アクティベーション、ライフサイクルを担う。
- `src/resource`
  リポジトリが管理する静的資源を格納する。
- `src/antlr`
  パーサーの文法ソースを格納する。
- `src/generate/parser`
  生成された ANTLR パーサー成果物を格納する。

`src/extension.ts` は Desktop とブラウザーの拡張機能の入口であり、
依存関係の構築とアクティベーションを Bootstrap に委譲する。

<a id="dependency-rules"></a>

## 依存関係の規則

次の規則を必須とする。

- Domain は Application、Infrastructure、Presentation、Bootstrap、VS Code、React、
  MUI、XyFlow、TanStack、その他のホスト・UI フレームワークをインポートしない。
- Application は Infrastructure、Presentation、Bootstrap をインポートしない。
- Presentation は Domain、Infrastructure、Bootstrap をインポートせず、
  Application の DTO、ビューモデル、ユースケース、中立的契約を利用する。
- Infrastructure は Presentation、Bootstrap をインポートしない。
  Application のポートを実装し、Domain の概念を利用できる。
- Infrastructure の具体的な依存関係を参照できるのは Infrastructure または Bootstrap のみである。
- `src/domain/models/units` 配下で廃止済みのユニットラッパーへの依存を禁止する。

これらの規則は全本番ソースルートの静的インポート、型のインポート、エクスポート、
動的インポート、`require`、import-equals 参照に適用する。

## Solution Shape

すべての重要な判断、不変条件、変換、ライフサイクル、公開名、契約、依存関係、
該当するテストについて、意味的な責務を持つ担当とパッケージ・レイヤーを一つ定める。
意味が安定している場所が責務を担い、外側のレイヤーはホスト、通信、フレームワーク、
表示に関する関心事を変換する。

重要な抽象化は、公開されるもの、レイヤーをまたぐもの、契約やライフサイクルを担うもの、
依存方向または意味的な責務を変更するものを指す。ポート、アダプター、
契約を担うラッパー、ライフサイクル管理者を含む。
通常のローカルヘルパーと型エイリアスは、エクスポートされている場合でも除外する。
ただしレイヤーをまたぐ、契約やライフサイクルを担う、依存方向や意味的な責務を変更する、
ポート、アダプター、契約を担うラッパー、ライフサイクル管理者の役割を果たす場合は対象とする。
重要な抽象化ごとに責務と境界を設ける理由を記録する。ポートは依存性逆転または
ホスト非依存の契約、あるいはその両方を担う場合に境界を設ける価値がある。
アダプターは該当する隔離、変換、エラーの正規化、ライフサイクル、互換性、
テスト境界の責務を持つ場合に境界を設ける価値がある。
同じ要求・応答のラッパーは、これらの責務のいずれかまたはポート契約としての価値が必要である。
保持する Application のファクトリーは構成またはユースケース境界の責務に基づき別途評価する。

関連する既存のフレームワーク、ライブラリー、プラットフォーム、確立済みリポジトリ機能のみを考慮する。
推測による調査は行わない。既存機能で可能な作業に独自機構を提案する場合のみ、
独自実装で補う必要性を正当化する。フレームワークの使用を外部境界に限定し、
内側のレイヤーをホスト非依存にする。

アーキテクチャ依存テストはカタログ登録済みのインポート、生成、パーサー、
テレメトリー、レイヤーの規則のみを自動で検証する。
意味的な責務、抽象化の価値、フレームワークの十分性、独自実装で補う不足の根拠は
レビュー担当者が判断する。qlty の比較と品質判定は [品質契約](validation.md#quality-contract) に従い、
証跡の識別と再利用には [証跡の契約](evidence.md#evidence-contract) を適用する。

承認済みスライスの責務またはパッケージ・レイヤー、契約または依存方向、
フレームワークまたは独自機構の選択、抽象化または責任、影響する変更面、
リスク、検証、承認境界が変化する場合は停止して再計画する。

<a id="composition"></a>

## 構成

`src/bootstrap/extension/activateExtension.ts` とその Bootstrap の協力要素が
明示的なコンポジションルートを構成する。

- Bootstrap は Infrastructure のアダプターと Application のユースケースを構築する。
- VS Code の Presentation は構築済みの依存関係を受け取る。
- Application のファクトリー関数は Application または Bootstrap のみから呼び出す。
- Infrastructure のクラスは Infrastructure または Bootstrap のみから生成する。
- Desktop 限定の WebAPI 利用可否を含む機能選択は、Presentation のコマンド登録前に Bootstrap で行う。
- アクティベーションは明示的なライフサイクル所有権を返し、解放可能な資源を拡張機能の
  コンテキストに登録する。

リポジトリではサービスコンテナーを使用しない。

<a id="parser-and-model-boundary"></a>

## パーサーとモデルの境界

- 生成パーサーコードと ANTLR ランタイムは `src/infrastructure/parser` 配下のみで使用する。
- `AjsRawUnit` はパーサーの Infrastructure 内に限定する。
- Infrastructure はパーサーに近い生データを `AjsDocument`、`AjsUnit`、
  関連するドメイン概念に正規化する。
- `AjsParserPort` は正規化済み文書またはリポジトリが管理する構文エラーを返す。
- Application、Presentation、Bootstrap のコードは生成パーサー型や生のパーサーデータを利用しない。
- 下流のユースケースにとって正規化モデルは唯一の本番ドメインモデルである。
- 正規化モデルの値と公開された検索コレクションの公開 TypeScript 契約は、
  ネストしたバケットを含め readonly とする。コンパイル時に利用者の書き込みを制約する。
  実行時の凍結や、作成者が別に保持する可変参照を通じた書き込みを防ぐ保証はない。
  構築時には可変のローカルビルダーを保持し、その既存参照を公開してよい。

新しいパラメーターとコマンドの意味における規範的な対象は JP1/AJS3 Version 13 とする。
利用者固有の整形は Application の投影または Presentation に置く。
再利用可能なビジネス上の意味のみ Domain が担う。

<a id="application-and-presentation-boundaries"></a>

## Application と Presentation の境界

Application はホスト非依存の動作と以下のデータ契約を担う。

- ユニット一覧の構築とテーブル行の投影
- 基本フローグラフ、および展開したフローグラフの DTO
- ユニット定義 DTO
- 順序付けた CSV 出力の入力
- 構文診断とパラメーターホバー結果
- 安定した一覧・フローのナビゲーション識別情報
- Application ポート経由の WebAPI インポート
- ホスト非依存の意味差分結果、標準化された要約、不変の出力コンテキスト
- 検証済みテレメトリーイベント

Presentation はホストと描画の関心事を担う。

- VS Code コマンド、診断、ホバーの Markdown、パネル、文書プロバイダー
- 保存ダイアログ、クリップボード操作、アクティブエディターの確認、メッセージの振り分け
- React コンポーネントの状態、テーブル表示整形、グラフ形状、ビューポート動作、
  検索、選択、展開
- Summary、Full、Audit、JSON のレポート投影とそのモード選択を含む、
  Application 結果のローカライズと表示

UI コンポーネントは DTO とビューモデルを使用する。
AJS 文法の出力を解析したり、ドメインオブジェクトをインポートしたりしない。

<a id="host-and-framework-boundaries"></a>

## ホストとフレームワークの境界

- `vscode` のインポートは `src/extension.ts`、Bootstrap、Infrastructure、
  `src/presentation/vscode` に限定する。
- React、MUI、XyFlow、TanStack、その他の UI フレームワークのインポートは
  `src/presentation/webview` に限定する。
- 本番ソースは Node 組み込みモジュールをインポートしない。
  ホスト固有の動作には注入した機能またはブラウザー対応のアダプターを使用する。
- 共通コードは Desktop とブラウザーのバンドル双方で安全に動作する必要がある。

<a id="transport-and-serialization"></a>

## 通信とシリアライズ

- 拡張機能からビューアーへの文書とビューアーから拡張機能へのイベントには、
  方向別の単純な DTO 契約を使用する。
- Webview のペイロードは標準 JSON でシリアライズ可能とし、
  循環オブジェクトグラフやラッパーの再構築に依存しない。
- Presentation のコールバックを実行する前にブラウザーのメッセージ入力を検証する。
- ホスト情報は外側の境界で解決し、単純なデータとして送信する。

共通 DTO、ビューアーメッセージ、Bootstrap、拡張機能の入口を変更する場合は、
Desktop と Web の明示的な検証を必要とする。

<a id="telemetry-boundary"></a>

## テレメトリーの境界

- Application が `TelemetryPort`、イベントカタログ、イベントビルダー、
  プライバシーの許可リストを担う。
- 呼び出し元は検証済みイベントのみを送信し、任意のイベント名やプロパティマップを送信できない。
- `@vscode/extension-telemetry` は
  `src/infrastructure/telemetry/VscodeTelemetryAdapter.ts` のみがインポートする。
- Infrastructure は検証済みイベントを SDK 用に変換し、送信や解放時の失敗を封じ込める。
- Bootstrap は SDK を使用するアダプターまたは何もしないアダプターを選択する。
- テレメトリーに定義内容、ファイルパス、資格情報、検索テキスト、個人識別子、
  生のエラーを決して含めない。

既存のイベント名とペイロードの意味は互換性の契約である。
新しい収集には明示的なプライバシー判断を含む承認済み機能が必要となる。

<a id="compatibility-contracts"></a>

## 互換性の契約

- `package.json` の `engines.vscode` が最小サポート対象の VS Code バージョンを定義する。
- Desktop とブラウザーのエントリーポイントはビルド・テスト可能である必要がある。
- パーサーと正規化モデルの変更は、対応する JP1/AJS 定義ファイルの動作を保持するか、
  明示的に承認された互換性変更を記録する。
- 大量、不正、エンコードされた入力のリスクは関連するユースケースと回帰スイートが担う。
- 読み取り専用 JP1/AJS WebAPI インポートは、責務を持つ機能が実環境の証跡と十分な
  利用者フィードバックを記録するまでベータ版とする。

<a id="change-policy"></a>

## 変更ポリシー

- 構造変更の前に動作を保持する。
- 非自明な作業は SDD で計画し、一度に一つの承認済み縦断スライスを実装する。
- パーサー、Application、アダプター、Presentation、テレメトリー、通信の契約を
  変更する場合には関連する境界の網羅性を確保する。テスト手法と追加・更新の必要性は
  [テスト戦略](validation.md#test-organization-and-repair) に従って判断する。
- アーキテクチャの例外を追加しない。必要な規則変更はアーキテクチャ判断として
  計画、レビュー、承認する。
- フレームワーク、ホスト、通信、整形の関心事を外側の境界に置く。
