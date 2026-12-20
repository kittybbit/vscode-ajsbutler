<!-- markdownlint-disable MD033 -->

# ドメイン規則

<a id="domain-rules"></a>

このディレクトリは複数の Application ユースケースで利用できる
JP1/AJS の共通ドメイン契約を格納する。

ドメイン規則は製品の安定した意味を記述する。利用者が開始する作業手順とは区別する。
パーサーツリー、VS Code API、UI フレームワークの型、実装ファイルのパス、移行順序に依存しない。

現在のドメイン規則は以下のとおり。

- [AJS 文書の正規化](./normalize-ajs-document.md)
- [JP1 パラメーターの解釈](./interpret-jp1-parameters.md)
- [JP1 の診断対象パラメーター規則](./jp1-diagnostic-parameter-rules.md)
- [AJS コマンドの生成](./generate-ajs-commands.md)

利用者・Application の作業手順は `docs/requirements/use-cases/` 配下に置く。
機能固有の実装判断は `docs/specs/features/` 配下に置く。
