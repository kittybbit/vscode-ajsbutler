<!-- markdownlint-disable MD033 -->

# Copilot CLI の指示

<a id="copilot-cli-instructions"></a>

このアダプターは CLI の入口となる。リポジトリ制約と委譲判断は
[AGENTS.md](../AGENTS.md)、ライフサイクル、承認と文書の責務は
[SDD ポリシー](../docs/specs/README.md)、各役割の権限と成果は
`.codex/agents/*.toml` が担う。

CLI の作業は Main が割り当てる範囲と権限に従い、他の役割を装う権限は持たない。
検証の網羅性は[検証ポリシー](../docs/specs/validation.md#validation-by-changed-surface)、
再利用可能な成果は[証跡ポリシー](../docs/specs/evidence.md)が担う。
