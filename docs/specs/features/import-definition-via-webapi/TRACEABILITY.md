# TRACEABILITY: import-definition-via-webapi

本記録は最初の読み取り専用エンドポイントを、その契約を制約する
JP1/AJS3 Version 13 のマニュアルの節に対応付ける。

規範的な根拠: JP1 Version 13 JP1/Automatic Job Management System 3 Command
Reference、マニュアル 3021-3-L49-20(E)、Part 3 API
(<https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/INDEX.HTM>)。

<!-- markdownlint-disable MD033 -->

<a id="first-endpoint"></a>

## 最初のエンドポイント

- マニュアルの 7.1.1 節「Unit list acquisition API」、コンポーネント ID `SC-009`。
- `GET /ajs/api/v1/objects/statuses?{query}` は指定ユニットと配下のジョブグループ、
  ジョブネット、ジョブの情報を返す。読み取り専用であり、下流の一覧、フロー、CSV、
  診断、ホバー、ユニット定義機能に定義データを提供できる。
- 7.1.2 節「Unit information acquisition API」、
  `GET /ajs/api/v1/objects/statuses/{unitName}:{execID}?{query}` は後回しとする。
  実行 ID を必要とし、ユニット一覧インポート後の詳細取得に適している。

<a id="manual-to-contract-mapping"></a>

## マニュアルから契約への対応

<!-- markdownlint-disable MD013 MD060 -->

| マニュアルの節               | 契約上の制約                                                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 6.1 API workflow             | 要求は JP1/AJS3 Web Console と Manager を通過し、各要求を認証する。                                                                    |
| 6.2 Authentication           | Infrastructure は JP1 ユーザーとパスワードから `X-AJS-Authorization` を設定し、資格情報は Domain と Application のロジックに含めない。 |
| 6.3 Data types               | マニュアルの記述に従い真偽値、整数、文字列、ISO 8601 の日時をモデル化する。                                                            |
| 6.4 Request format           | `/ajs/api/v1`、ヘッダー、クエリーパラメーター、UTF-8 JSON を保持する。                                                                 |
| 6.5 Response format          | リポジトリ固有の対応付けの前に、マニュアルの成功・構造化エラー応答パターンに従う。                                                     |
| 6.6.1 API component list     | 最初のエンドポイントをユニット一覧取得 `SC-009` に対応付ける。書き込み・更新 API は範囲外とする。                                      |
| 6.7 Usage notes              | SSL、権限、引数バイト制限、不正要求のステータス、Manager 接続制限を考慮する。                                                          |
| 7.1.1 Unit list acquisition  | パス、クエリー、ステータス、応答本文、`all` の結果 1,000 件の制限を対象とする。                                                        |
| 7.2.1 Status resource        | 各結果を定義、状態、リリース情報のコンテナーとして扱う。                                                                               |
| 7.3.1 Unit definition object | ユニットの正規化された識別情報と定義属性には定義オブジェクトを使用する。                                                               |
| 7.4.2 API constants          | `LowerType`、`SearchTargetType`、`MatchMethods`、`UnitType`、`GenerationType`、状態フィルターはマニュアルを出典とする。                |
| Appendix D                   | 当該 API・資源から利用可能と文書化されたユニット情報メンバーのみを含める。                                                             |

<!-- markdownlint-enable MD013 MD060 -->

<a id="initial-request-and-response"></a>

## 最初の要求と応答

- 必須クエリー: `mode`、`manager`、`serviceName`、`location`。
- 推奨する既定値: `searchLowerUnits=YES` と `searchTarget=DEFINITION`。
  7.1.1 節の任意パラメーターは対象限定のインポートテストでのみ使用する。
- 必須ヘッダー: `X-AJS-Authorization`。任意ヘッダー: `Accept-Language`。
- 成功: `200` と `statuses`、`all`。既定で定義のみのデータを要求する。
  状態・リリースフィールドはスキーマに残してよいが、Application の正規化では必須としない。
- 文書にあるエラー: `400`、`401`、`403`、`404`、`409`、`412`、`500`。

<a id="error-mapping"></a>

## エラーの対応付け

<!-- markdownlint-disable MD013 MD060 -->

| マニュアルの応答    | インポートエラー                                             |
| ------------------- | ------------------------------------------------------------ |
| `401`               | 認証失敗                                                     |
| `403`               | 認可失敗                                                     |
| `404`               | 利用不能またはアクセス不能なリソース                         |
| `412`               | Web Console 利用不能                                         |
| `400`、`409`、`500` | 回復可能なエラー。安全なマニュアルのステータス詳細を保持する |

<!-- markdownlint-enable MD013 MD060 -->

ネットワーク障害、タイムアウト、キャンセル、Web ホストからの未対応アクセス、
不正な応答は、リポジトリが管理するエラー分類とする。
利用者向けエラーに資格情報、認証ヘッダー、サーバーの秘密情報、取り込んだ定義内容、
ローカルファイルパスを公開しない。

<a id="compatibility"></a>

## 互換性

- Desktop は VS Code の資格情報取得と Infrastructure の HTTP アダプターを使用できる。
- 共通 Domain・Application DTO は `vscode`、Node 通信モジュール、
  生成された OpenAPI クライアントや Webview コードをインポートしない。
- ブラウザーで安全に動作する通信と認証が実装されテストされるまで、
  ブラウザーホストでのインポートは未対応とする。
- 生成モックとスタブは Domain・Application コードの外側に置き、OpenAPI ソースから再現可能とする。
