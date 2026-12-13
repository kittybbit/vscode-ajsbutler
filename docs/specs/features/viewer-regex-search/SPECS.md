# Viewer regular-expression search

## Purpose

Let users find JP1/AJS units by pattern in the loaded definition from the
Unified Viewer or either standalone viewer. Give the query more editable
space and bring the Previous and Next controls closer together in the same
shared toolbar.

## Source

- [機能提案整理, Phase 3](chatgpt-conversation://6b06ed52-17a8-83e8-867a-586ae2c6cb07).
  Shared search logic, query and results, and result navigation shipped in
  `7677a5a`. That change excluded regular expressions. Shared Viewer
  Components closed in `d6dc21e`.
- [Navigate between Unit List and Flow Graph](../../../requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md)
- [Explore Flow Graph](../../../requirements/use-cases/uc-explore-flow-graph.md)
- Current conversation requests more editable query space, tighter Previous
  and Next spacing, and a better-balanced search control.

## Requirements and acceptance

- **VRS-1. Search mode.** The existing trimmed, case-insensitive literal
  substring search is the default. The shared search control offers a
  localized, keyboard-operable regular-expression toggle with an accessible
  name and pressed state. Regex mode uses the submitted pattern as entered,
  including case, escapes and meaningful whitespace, with case-insensitive
  Unicode matching. Empty input clears the search. Clear removes the text,
  results and search feedback while keeping the selected mode.
- **VRS-2. Matching.** In regex mode, match each unit name, absolute path,
  comment and definition parameter value individually using its source text.
  Return one result per absolute path in definition pre-order. List columns,
  sort and filters and current Flow scope do not limit the results.
- **VRS-3. Results and sessions.** A new successful search starts at the
  first result. Next and Previous wrap and reveal through existing List and
  Flow rules. The Unified Viewer retains the query, search mode, results and
  cursor across List and Flow switches. Standalone List and Flow use the same
  rules with independent per-panel sessions. On an accepted definition
  refresh, rerun the submitted search without moving focus and preserve its
  current path if it still matches. Otherwise select the first remaining
  result or clear the cursor. An unavailable definition keeps the query and
  mode while removing results.
- **VRS-4. Invalid patterns and recovery.** A submitted invalid pattern
  produces localized, visible feedback announced to assistive technology.
  Clear the match count and current match and disable result navigation.
  Preserve input, search mode and viewer context. Distinguish this state from
  a valid search with zero hits. A successful subsequent submission returns
  to normal result navigation. An invalid, cleared or superseded search
  cannot reveal stale results.
- **VRS-5. Responsiveness.** Large loaded definitions and patterns whose
  evaluation could take arbitrarily long leave the viewer responsive.
  Users can edit or clear the search and switch views while a search is
  pending. A superseded search or definition cannot replace current results
  or trigger a reveal.
- **VRS-6. Search layout.** Give query text more visible editing space in the
  Unified Viewer and standalone List and Flow at widths where the toolbar
  has room. Bring the Previous and Next icons closer together by tightening
  their horizontal spacing while preserving each button's interactive area,
  accessible label, focus indicator and separate activation. Keep the query,
  regex toggle, result count and actions visually aligned and easy to locate.
  At narrow widths the layout keeps the editable field usable and its
  controls visible, reachable and distinct. Preserve keyboard shortcuts,
  focus behavior and result navigation.

## Decisions and impact

- The pattern is ECMAScript regex source with fixed `iu` flags. Users enter
  the pattern body directly. Slashes are literal pattern characters and
  flags have no separate input. The portable feature contract covers
  ECMAScript regex syntax supported by the VS Code 1.75.0 desktop runtime
  and the supported web runner. Syntax rejected by the runtime receives
  invalid-pattern feedback.
- The mode applies on submission. Changing mode cancels any pending search
  and clears its submitted state, count, cursor and search feedback while
  preserving the draft. A draft edit cancels a pending search. A new valid
  submission uses the existing reveal behavior. If the user has switched
  views while it runs, publish results without a delayed focus move. A
  completed current result remains available for normal mode switches and
  explicit navigation.
- Show localized pending and failure feedback. A 4,096 UTF-16 code-unit
  pattern limit, 1,048,576 UTF-16 code-unit limit for a field processed by the
  search, and a 10-second end-to-end background search deadline bound the
  work. An exceeded limit ends the search with explicit localized feedback
  and without publishing partial results. An unavailable worker shows a
  separate recoverable error. The user can clear, retry, change the pattern
  or return to literal search.
- Retain the shared search entry points, definition fields, unit identity
  and reveal rules, including Flow scope transitions for a valid result and
  relationship focus from List.
- Keep the existing telemetry event category and payload. Queries, patterns,
  field values, unit identities and engine error text stay out of telemetry.
- At Feature Exit, propagate the durable search contract to the viewer use
  cases and README and record the visible changes in the changelog. The
  [roadmap](../../roadmap.md) has no matching entry.

## Compatibility

- Preserve JP1/AJS definition parsing and unit identity. Evaluate patterns
  against viewer definition values. JP1/AJS input syntax remains governed
  by the definition parser.
- Preserve the VS Code ^1.75.0 minimum and desktop and web viewer behavior.

## Non-goals

- Advanced Search and other Phase 4 work, field-specific queries, search
  profiles, and cross-document search.
- New List or Flow navigation, scope, export or definition actions.
