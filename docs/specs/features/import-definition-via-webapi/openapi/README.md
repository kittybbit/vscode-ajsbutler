<!-- markdownlint-disable MD033 -->

# OpenAPI 契約: import-definition-via-webapi

<a id="openapi-contract-import-definition-via-webapi"></a>

<a id="purpose"></a>

## 目的

このディレクトリには読み取り専用インポート機能が利用する、対応済み JP1/AJS3 WebAPI の
部分集合のリポジトリ内 OpenAPI 契約を格納する。

OpenAPI ファイルは JP1 Version 13 JP1/Automatic Job Management System 3
Command Reference、マニュアル 3021-3-L49-20(E)、Part 3 API から派生する。
リポジトリのテスト可能な契約として使用し、製品マニュアルを規範的な根拠として保持する。

<a id="layout"></a>

## 配置

- `jp1-ajs3-webapi.v13.openapi.yaml`: 対応する JP1/AJS3 Version 13 の
  WebAPI エンドポイントのソース契約

<a id="generation-policy"></a>

## 生成ポリシー

- このディレクトリの OpenAPI ソースファイルを手編集する。
- 生成されたモック、クライアント、スタブ成果物を手編集しない。
- 実行時または Infrastructure の生成物は `domain` と `application` モジュールの外に置く。
- 生成テスト成果物はテストまたはフィクスチャのパス、Infrastructure の成果物は
  Infrastructure 固有の生成用パスを優先する。
- 生成物を導入する際には生成スクリプトを追加または更新し、
  コミットした生成物を OpenAPI ソースから再現できるようにする。
- Prism ベースのテストフィクスチャは `sample/` から応答例を派生できるが、
  生成されたフィクスチャファイルは本ソース契約ディレクトリの外に置く。

<a id="traceability"></a>

## 追跡性

対応する各エンドポイントは次の項目に使用した JP1/AJS3 マニュアルの節を記録する。

- API の処理手順と認証
- 要求のパス、メソッド、ヘッダー、パラメーター、本文
- 応答のステータス、ヘッダー、本文
- エラー応答の対応付け
- API 利用上の注意とホストの制約

最初のエンドポイント監査は
`docs/specs/features/import-definition-via-webapi/TRACEABILITY.md` に記録している。
