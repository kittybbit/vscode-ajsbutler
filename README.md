# JP1/AJS Butler

<!-- markdownlint-disable MD013 -->

JP1/AJS3 定義ファイル可視化ツール

JP1/AJS3の定義ファイルをVS Code上で解析し、ユニット一覧で検索したり、ジョブネットをフロー図で確認したりできる拡張機能です。定義を開いたまま、必要なジョブや構造を調べられます。

[English product page](README.en.md)

<!-- markdownlint-disable MD033 -->
<p>
  <img src="images/unit-list.png" alt="JP1/AJSのユニット一覧。検索欄とユニット名、上位ユニット完全名、ユニット種別を表示しています。" width="720">
</p>
<p>
  <img src="images/unit-flow.png" alt="JP1/AJSのジョブネットフロー。ユニット間の関係と左側の階層ツリーを表示しています。" width="720">
</p>
<!-- markdownlint-enable MD033 -->

## こんな課題を解決します

- JP1/AJSの定義ファイルをテキストのまま読み続けるのが大変
- 大きなジョブネットの階層や依存関係を追いにくい
- 必要なジョブや定義項目を探すたびにファイル全体を見直している
- 障害調査や変更確認で、同じ定義を何度も追いかけている

## 主な機能

### ユニット一覧

JP1/AJS定義から、ジョブやジョブネットなどのユニットを一覧で確認できます。階層とユニットの情報を同じ画面で追えます。

表示列メニューには、基本情報、実行環境、異常終了・リトライ、スケジュール、イベントジョブ、ファイル転送の6種類のプロファイルがあります。全選択・全解除とプロファイル選択は上部に固定され、個別の列設定をスクロールしながら操作できます。プロファイルを適用した後は選択欄が案内表示に戻り、手動で列を調整してから同じプロファイルを再適用できます。

### 統合ビューアー

`View: Open JP1/AJS Unified Viewer` で、同じパネル内の一覧とフローを切り替えられます。選択したユニットを移動先で表示できる場合はその位置を開き、一覧とフローそれぞれの表示状態を保ちます。従来の一覧・フローを個別に開くコマンドも引き続き使えます。

### 検索と絞り込み

一覧やフローの検索で、必要なユニットを探せます。フローでは現在の範囲にある名前、コメント、パスを検索し、該当する位置へ移動できます。

### フロー図とネスト

ジョブネットの構造とユニット間の関係をフロー図で確認できます。ネストしたジョブネットは同じ画面で展開し、内部のフローへ入って確認できます。
フロー画面の保存とコピーからSVGまたはPNGを選べます。出力には画面外の要素を含む現在のフロー範囲と展開状態が反映されます。Desktop版の保存はVS Codeの保存先選択を使い、Web版はブラウザーからダウンロードします。コピーではSVGをテキスト、PNGを画像として扱います。クリップボードの機能はホストと権限に依存し、PNGの上限を超える大きさのフローはSVGで出力してください。

### ユニット詳細

一覧やフローで選んだユニットの定義情報を確認できます。対応する範囲では、`ajsshow` や `ajsprint` のコマンド文字列も詳細に表示します。拡張機能がこれらのコマンドを実行したり、実行環境と連携したりする機能ではありません。

### CSV出力

表示中のユニット一覧をCSVとしてコピーできます。保存を選んだ場合は、VS Codeの保存先選択を経てファイルに書き出します。

### Semantic Diff

`JP1/AJS: Compare Definition` で、現在の定義と選択した定義ファイル、または Git の `HEAD` を意味単位で比較できます。Git の `HEAD` は組み込み Git 拡張機能とリポジトリが利用できる場合だけ使え、取得したコミットの `Repository.show` の内容を比較元にします。インデックスや作業ツリー、Git CLI、`.git` の直接参照は行いません。Gitが使えない場合もファイル比較は利用できます。比較が成功すると、専用のSemantic Diff Explorerで概要カード、変更ツリー、確認が必要な項目の絞り込みを確認できます。項目から保持した比較元・比較先の定義範囲やFlow Viewerへ移動でき、Explorerはread-onlyで比較結果を変更しません。キーボード操作、高コントラスト表示、色以外の状態表示にも対応しています。OutputからSummary、Full、Audit、JSON の出力モードを選べます。Fullが既定の人向けレポートで、Summaryは概要、Auditは判断根拠、JSONはロケールに依存しない自動処理向けです。表示中のMarkdownは `JP1/AJS: Copy Semantic Diff Markdown` で明示的にコピーでき、MarkdownまたはJSONは `JP1/AJS: Save Semantic Diff Output` で保存できます。保存やコピーは自動では行われません。

### 診断とホバー

定義の診断結果をエディターで確認できます。対応するパラメーターにカーソルを合わせると、ホバーで補足情報を確認できます。

### WebAPI import beta

`JP1/AJS: Import JP1/AJS Definition via WebAPI (Beta)` で、利用者が指定したJP1/AJS WebAPIエンドポイントから定義情報を読み込めます。この機能はread-onlyのbeta版で、Desktop版のVS Codeでだけ利用できます。定義の変更や書き戻しは行いません。

## クイックスタート

1. [VS Code MarketplaceからJP1/AJS Butlerをインストール](https://marketplace.visualstudio.com/items?itemName=kittybbit.vscode-ajsbutler)します。
2. JP1/AJSの定義ファイルを、VS Codeのアクティブなエディターで開きます。
3. 必要に応じて、ステータスバーの言語モードを `JP1/AJS`（識別子 `jp1ajs`）に変更します。ファイルの自動認識を前提にしていません。
4. コマンドパレットから `View: Open JP1/AJS Unified Viewer` を実行します。

一覧が表示されたら、検索欄でユニットを探し、行の詳細を開いてください。上部の切替ボタンでフローに移動できます。独立した画面を使う場合は、`View: Open JP1/AJS table viewer` または `View: Open JP1/AJS flow viewer` を実行してください。

## 画面と操作

一覧画面では、ユニットの階層を確認しながら検索、列の表示、詳細の確認、CSV出力を行えます。フロー画面では、検索結果をたどり、関係するユニットを選び、ネストしたジョブネットを展開できます。

Semantic Diffは `JP1/AJS: Compare Definition` から起動します。比較元は定義ファイルまたは Git `HEAD` から選びます。成功するとExplorerが開き、変更ツリーの確認、確認が必要な項目の絞り込み、保持した定義範囲やFlow Viewerへの移動、Outputからのレポート表示を行えます。キーボードだけでも操作でき、確認が必要な項目がない場合はその状態が明示されます。モードを選ぶと、同じ比較結果を一度だけ使って選択した出力を表示します。Markdownのコピーと出力の保存は、表示後の明示的な操作です。

## 対応範囲

- JP1/AJS3の定義を対象に、一覧、検索、フロー、詳細表示、診断などを提供します。
- 一覧とフローの表示は、Desktop版とWeb版のVS Codeで利用できます。共通の表示機能でも、ホストごとの制約があります。
- VS Code互換性は、`package.json` の `engines.vscode` にある `^1.75.0` を基準にします。
- Semantic Diffのファイル比較はDesktop版とWeb版で利用できます。Gitの
  `HEAD` はホストが組み込みGit APIを提供する場合だけ利用でき、Git実行
  ファイルは必要ありません。
- リポジトリの代表例では、UTF-8とShift_JISの定義を扱う検証を行っています。すべての製品バージョンや定義形式を保証する対応表ではありません。
- WebAPI import betaはDesktop版だけで利用できます。Web版で同じ通信機能は使えません。

## セキュリティとプライバシー

この拡張機能は、利用者が開いたローカル定義を読み取って、一覧、フロー、診断、比較などの依頼された処理を行います。元の定義ファイルを自動で書き換えません。

テレメトリでは、拡張機能の起動、テーブル/フロー表示、検索、CSV出力、WebAPI import、Semantic Diffとその出力について、固定カテゴリの集計情報を送信することがあります。定義内容、ファイルパス、ジョブ名やユニット名、検索文字列、資格情報、コマンド文字列などは送信しません。VS Codeの `telemetry.enableTelemetry` 設定を尊重します。対象イベントと送信項目は[テレメトリ要件](docs/requirements/cross-cutting/telemetry.md)を参照してください。

テレメトリ通信はテレメトリ用のアダプターを通じて行われます。CSVは、利用者がコピーまたは保存を選んだときに出力します。ファイルに保存する場合だけ、保存先を指定します。ファイルへの保存は利用者の操作で行います。
フロー図の保存とコピーも、形式を選んだときだけ実行します。保存先やクリップボードの内容はテレメトリに含めません。

WebAPI import betaを使う場合だけ、利用者が選択したJP1/AJS WebAPIエンドポイントへread-onlyの通信を行います。拡張機能の通常のローカル定義確認にWebAPI接続は必要ありません。

## 制約と既知の問題

- 不正な定義や解釈できない項目では、診断やエラーが表示されることがあります。すべての定義を完全に解釈できるとは限りません。
- `ajsprint` は詳細画面に表示するコマンド文字列の生成に使います。拡張機能からのコマンド実行は行いません。
- WebAPI import betaは、実際のJP1/AJS環境や接続条件によって利用できる範囲が変わります。現在はread-only、beta、Desktop-onlyです。

## Issueとフィードバック

不具合、対応してほしい定義、表示上の問題は、[GitHub Issues](https://github.com/kittybbit/vscode-ajsbutler/issues)へ報告してください。定義内容、ファイルパス、サーバー名、資格情報などの業務情報はIssueに貼り付けないでください。

## 開発への参加

開発環境、テスト、Web版の確認、ANTLR、SDD、AI Agent、デバッグ、リリース手順は [CONTRIBUTING.md](https://github.com/kittybbit/vscode-ajsbutler/blob/main/CONTRIBUTING.md) にまとめています。

## ライセンス

[MIT License](LICENSE)

本拡張機能は、JP1/AJSの公式製品ではないOSSです。

## English

[Read the English product page](README.en.md)

VS Code and JP1/AJS are trademarks of their respective owners.

<!-- markdownlint-enable MD013 -->
