# 機能仕様書：SDD 文書とエージェント設定の日本語化

## 目的

SDD の仕様、要求事項、運用手順およびリポジトリ固有のエージェントとスキルの説明を日本語で統一する。
OpenAI の公式ガイドと GitHub Spec Kit の実践を参照し、プロジェクトの SDD 運用を明確にする。

## 根拠

- 現在の会話におけるユーザーの指示。
- [OpenAI の AGENTS.md ガイド](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- [OpenAI のサブエージェントガイド](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- [OpenAI のスキル作成ガイド](https://learn.chatgpt.com/docs/build-skills)
- [OpenAI のスキルとプロンプトに関する解説](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra)
- [GitHub Spec Kit のクイックスタート](https://github.github.com/spec-kit/quickstart)
- [既存の SDD ポリシー](../../README.md)

## 要求事項と受入条件

- `docs/specs/` と `docs/requirements/` に含まれる人が読む Markdown 文書を日本語化する。
  現行の機能文書、テンプレート、既存の WebAPI 機能文書も含む。
- `AGENTS.md`、`.agent.md`、`.github/copilot-instructions.md`、PR テンプレート、
  `CONTRIBUTING.md` の該当文書を日本語化し、一貫した運用用語を用いる。
- `.codex/agents/*.toml` の説明と指示、リポジトリ固有のリリーススキルの
  `SKILL.md` と `agents/openai.yaml` の人が読む説明を日本語化する。
  エージェント設定に固定されたモデルと推論レベル、および関連する運用指示を削除する。
  公式の設定仕様に従い、エージェント定義の必須項目とスキルの起動条件を確認する。
  親の実行権限を変更できない役割別のサンドボックス指定については、公式仕様に沿って整理し、
  読み取り専用の役割指示、実行環境の既存権限、承認境界を保持する。
- 機械が参照するファイル名、設定キー、コマンド、ライフサイクルの識別子と値、承認記録、
  パスおよび既存の契約を保持する。文書内リンクとアンカーの到達性を検証する。
- 公式ガイドとの対応を説明できるようにし、役割ごとの権限と責務、必要な参照情報、
  仕様・計画・実装・検証・レビューの関係が一貫していることを確認する。
  公式文書には複数の実践方法があるため、採用する規則とリポジトリ固有の判断を明示する。
- 計画と実装を横断的に独立レビューし、指摘に対応した後、修正版について指摘がなくなるまで
  再レビューする。対象全体について Markdown、TOML、YAML とリンク、運用シナリオを検証する。

## 既存運用への影響

- 文書に含まれる指示、モデル設定と実行時に解釈される設定ファイルが変更対象となる。
  現行の SDD の承認、委譲、独立レビュー、検証、証跡、スタック統合規則が相互に整合することを
  確認する。公式ガイドとの照合による運用上の変更は計画で明示する。
- 独立して進めているテスト削減機能の作業内容と承認履歴を維持する。
- OpenAPI の公式定義ファイルと過去の変更履歴、公開向け英語 README は既存の用途を保持する。

## 互換性

- JP1/AJS の動作、VS Code の対応範囲、Desktop と Web の契約、外部向け API を維持する。

## 対象外

- 製品実装と実行時の依存関係に対する変更。
- 一時退避中のテスト削減機能の内容変更。
