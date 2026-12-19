# SPECS: import-definition-via-webapi

<!-- markdownlint-disable MD033 -->

<a id="purpose"></a>

## 目的

サーバー側の定義データを読み取り専用で取り込む JP1/AJS WebAPI の経路を提供する。

<a id="source"></a>

## 根拠

- ユースケース: `docs/requirements/use-cases/uc-import-ajs-definition-via-webapi.md`
- 規範的リファレンス: JP1 Version 13 JP1/Automatic Job Management System 3
  Command Reference、マニュアル 3021-3-L49-20(E)、Part 3 API
  (<https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/INDEX.HTM>)

<a id="requirements-and-acceptance"></a>

## 要求事項と受入条件

- 対応する経路は読み取り専用とする。書き込みや更新操作を追加しない。
- 実際の JP1/AJS3 環境での検証と十分な利用者フィードバックがベータ終了判断を
  裏付けるまでは、コマンドラベル、CHANGELOG の項目、利用者向け文書でベータ版と明示する。
- 最初のインポートは VS Code コマンドと Webview コードの外の入力手順で公開し、
  Application のユースケース `ImportAjsDefinitionViaWebApi` に引き渡す。
- 要求、認証、通信、タイムアウト、応答のデコード（解析）は Infrastructure に置く。
  Application の境界には要求・結果 DTO、正規化定義、構造化エラーを使用し、
  下流の利用側は生の通信オブジェクトに依存しない。
- リポジトリ固有の前提を加える前に Version 13 のマニュアルに従う。
  OpenAPI はマニュアルから派生しテスト可能な部分集合としてエンドポイント単位で追加する。
  マニュアルの代替にせず、ソースを
  `docs/specs/features/import-definition-via-webapi/openapi/` 配下に置き、マニュアルの節を引用する。
- OpenAPI から再現可能なモックサーバーとクライアント・テストスタブを生成する。
  生成物を手編集せず再生成し、スタブは Infrastructure またはテストの境界に配置する。
  モックは成功、認証・認可失敗、タイムアウト、予期しない状態、不正な応答を網羅する。
  Application のユースケースはリポジトリが管理するポートと DTO を利用する。
- WebAPI データを正規化し、実用上可能な場合はローカルファイルのフローに合流させる。
  WebAPI から正規化定義への境界を優先する。ローカル AJS 入力と同等のテキストを API が
  返す場合のみローカルパーサーを使用する。
- 認証、接続、未対応ホスト、不正な応答を回復可能なインポートエラーとして報告する。
  資格情報、トークン、サーバーの秘密情報、取り込んだ定義内容、ローカルファイルパスを
  エラーに公開しない。キャンセル、認証と認可の失敗、ネットワークとタイムアウトの失敗、
  未対応ホスト、予期しないステータスコード、応答構造の不一致を区別する。

<a id="compatibility"></a>

## 互換性

- Desktop の Infrastructure は VS Code の秘密情報ストレージと Desktop 対応の HTTP 通信を利用できる。
- 共通の Domain と Application コードでは VS Code、Node 専用 API、生成クライアント、
  Webview コード、WebAPI の通信型をインポートしない。
- Web の実行は Node のネットワーク、ファイルシステム、プロセス、プロキシ、
  証明書、資格情報ストアの API を前提としない。
  ブラウザーで安全に動作する通信と認証モデルを明示的に実装しテストするまでインポートは未対応とする。

<a id="beta-exit"></a>

## ベータ終了

ベータ版の動作は読み取り専用とし、対象エンドポイントを限定する。
マニュアルへの追跡性、再現可能な OpenAPI 生成物、成功・失敗経路の自動テストの網羅性、
実環境のスモーク証跡、十分な利用者フィードバックを記録した後にのみベータ表示を外す。
ベータ版にも構造化エラーと Desktop・Web の明示的な動作が必要である。

<a id="non-goals"></a>

## 対象外

- JP1/AJS WebAPI への書き込み、更新操作。
- サーバー定義がローカルパーサーの入力とバイト単位で一致するとの前提。

<a id="open-questions"></a>

## 未解決の質問

- 実際の JP1/AJS3 環境で `searchTarget=DEFINITION` の返す属性は
  正規化モデルにとって十分か。
- 返される `parameters` メンバーは現行のパーサー相当の解釈にとって十分か。
  ユニット定義を同等にするためにさらに API の呼び出しが必要か。
- ベータ中の最初のコマンドでは `searchLowerUnits` を質問するか、
  選択した場所の下の全ユニットを既定とするか。
