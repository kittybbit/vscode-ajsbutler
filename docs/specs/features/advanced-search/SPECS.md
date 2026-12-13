# Feature Specification: Advanced Search

## Purpose

Find JP1/AJS units by definition fields in the Unified Viewer. Users can combine
conditions, carry the results between List and Flow, reuse searches, and save
a result report.

## Source and ownership

- Phase 4 (Advanced Search) in the user-selected 「機能提案整理」 conversation
  (`6b06ed52-17a8-83e8-867a-586ae2c6cb07`).
- [Unified Viewer search and navigation](../../../requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md).
- [JP1/AJS parameter interpretation](../../../requirements/domain-rules/interpret-jp1-parameters.md).
- [Visible-list CSV export](../../../requirements/use-cases/uc-export-unit-list-csv.md).

## AS-1. Field and compound search

- Open a localized Advanced Search editor in the Unified Viewer. Select a
  field and operator per row, combine 1–12 rows with All (AND) or Any (OR),
  optionally negate each condition, and explicitly submit or clear. Nested
  groups and regular expressions in this editor are outside the initial
  contract. Literal and regex search remain available in the existing control
  when Advanced Search is closed. Only one search can provide active results.
- Select normalized unit name, absolute path, type code, comment, or a
  registered JP1 parameter key. The parameter-text selector searches the
  retained normalized parameter text for that exact key, including definition
  quoting and escapes. Its scope is distinct from parameter interpretation.
  Display enough field context to distinguish these two uses. Offer
  suggestions discovered from the accepted definition, and allow users to
  type a known registered key even when it has no suggestion or occurrence.
  Such a key is valid and evaluates as indeterminate wherever it is absent.
  Reject unregistered keys. Refresh suggestions on a definition update
  without deleting a selected valid key or publishing old suggestions.
- Contains and Equals use a trimmed, locale-independent lowercase operand
  for text. Contains requires a nonblank operand. Equals with a blank operand
  matches a retained empty string. Source strings are compared as stored
  after lowercasing, with no source trimming. On repeated keys a positive
  text predicate matches if any occurrence matches. Negation applies to the
  whole predicate, so a known match on any occurrence defeats its negation.
  A missing raw field is indeterminate rather than a negative match.
- Conditions evaluate to true, false or indeterminate. NOT preserves
  indeterminate. AND is false if any condition is false, true if all are
  true, and indeterminate otherwise. OR is true if any condition is true,
  false if all are false, and indeterminate otherwise. Include a unit only
  when its aggregate evaluates to true.
- Accept at most 1,024 UTF-16 code units per operand. Bound scan work and
  result size. Keep the editor responsive while a query runs. Cancellation,
  an invalid condition, an exceeded limit and an unavailable definition
  cannot publish partial results. Distinguish failure from zero matches.
- Evaluate one accepted definition only. Return one match per absolute path
  in definition pre-order, regardless of List columns, sort or filters and
  the current Flow scope. List identifies matches in context and can narrow
  to matches using a List-only filter that starts off. Existing hidden-target
  feedback applies when a filter hides a reveal target. Flow preserves the
  graph and highlights the same units. Next and Previous wrap around. The
  ordinary List Copy CSV and Save CSV actions continue to export visible
  rows and columns. Turning the matches filter on includes only the visible
  matching rows, and turning it off restores the ordinary visible row set.
- List/Flow switching retains the editor, ordered results and cursor without
  advancing the cursor. New submission starts at the first result. On
  definition refresh, reevaluate the submitted query without moving focus,
  keeping the current path if it still matches. While the definition is
  unavailable, retain the draft and clear results. Editing, replacing,
  closing or clearing an advanced query invalidates its current result.
  Superseded work cannot reveal or export units. On an eligible automatic
  Advanced result in Flow, reveal and select a matching job group and
  retain its applicable jobnet scope without moving keyboard focus into the
  tree. Explicit Next, Previous and reveal or mode-switch actions retain
  their existing focus behavior, as do literal and regex search.
- Use localized labels, keyboard operation with visible focus and announced
  status and result counts. Keep narrow layouts operable and avoid stealing
  focus on a refresh or late response.

## AS-2. Definition presence and effective origins

- Parameter rules apply only to the documented combinations below. Expose
  explicit presence separately from effective origin. An omitted applicable
  parameter can have a default or inherited value. Distinguish explicit,
  unset, defaulted, inherited, not applicable and unparseable. A missing
  dependency or uncertain applicability remains unknown. Neither unknown,
  unparseable nor not applicable satisfies an absence condition or a
  negative value condition. A positive origin condition may query these
  states explicitly. A syntactically retained occurrence can establish
  presence even when its value cannot be interpreted.
- File monitoring jobs (`flwj`, `rflwj`) receive declaration checks for
  `flwf` and `flwc`: present/absent and origin selection. An omitted
  `flwf` is absent and unset on these known applicable types. A single
  retained quoted `flwf` is explicit when its content uses only the
  documented quote/hash escapes (`#"` and `##`) and decodes to 1–255
  UTF-8 bytes. The byte measurement is the repository's encoding
  convention, without claiming validity against an unknown Manager
  encoding or filesystem. A retained bare, malformed, empty, overlong
  or repeated definition is present and has an unparseable origin.
  If parsing rejects the entire definition, no parameter matches can be
  produced. On an unknown type, both declaration predicates are
  indeterminate. On a known inapplicable type they cannot match, including
  under negation. `flwf` has no interpreted value comparison.
  `flwc` defaults to `c`, and its parsed value can be compared for equality.
  Duplicates make its effective value unparseable. Use
  [the quoted filename form in v13 Command Reference 5.2.10](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0225.HTM#d36e142101)
  and the existing product rules
  [for file monitoring defaults](../../../requirements/domain-rules/interpret-jp1-parameters.md)
  and [file-monitoring parameter syntax](../../../requirements/domain-rules/jp1-diagnostic-parameter-rules.md).
- For the supported standard `n` jobnet hierarchy, `rg` may be declared
  on the root only, with default `1`. Establish that root from actual parent
  links in the accepted parsed tree. The first `n` must be immediately
  under an explicit valid `g` with a contiguous explicit `g` chain through
  the top-level parsed group. A contiguous `n` descendant inherits that
  root's effective value, whether the root declared it or defaulted. A
  detached `n`, unsupported or broken ancestry, and missing or unreliable
  ancestor `ty` yield unknown. They do not prove root declaration,
  absence, default or inheritance even when the DTO has a root flag. A
  nested declaration is not applicable, and an unexpected retained nested
  `rg` makes the effective state unparseable. A root accepts a single
  decimal in the documented maximum range, 1–999, comparing its normalized
  decimal value. This range reflects the definition's expressible value,
  without asserting the installed Manager limit. Duplicate or malformed root
  values make both the root and dependent result unparseable. See the v13
  Command Reference on [job groups](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0218.HTM)
  and [jobnet generation counts](https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4920e/AJSO0219.HTM#d36e136136).
- `flwc` and `rg` effective equality applies only to explicit, defaulted or
  inherited values. Origin and declaration operators query distinct facets.
  An invalid or missing `ty` must not establish known applicability from
  a normalized fallback. Phase 4 does not infer business conditions, runtime
  variables, Manager configuration, or other fields' effective values.

## AS-3. Query reuse

- Save a validated query under an explicit name, recall it, replace a saved
  query with the same name on explicit save, or delete it. Keep at most 24
  names of up to 64 UTF-16 code units, trimmed and unique
  case-insensitively. A named save shows that condition values are stored
  for the current VS Code workspace and can contain sensitive text. Persist
  only named queries in workspace extension state. Their records contain
  neither definition identities nor result rows. They do not participate
  in Settings Sync or workspace files. A storage failure leaves the last
  acknowledged view intact and produces localized feedback.
- Keep the 20 most recent distinct successfully evaluated advanced queries
  in memory per live Unified Viewer panel, newest first. Count zero matches
  as successful. Definition refreshes do not add entries. Clearing history
  and closing the panel discard its entries. Profile or history recall
  restores the editor and reevaluates the query against the current accepted
  definition. Limit and validate stored/received values on both sides of
  the webview boundary and surface unusable storage data without applying
  it as a query.

## AS-4. CSV of search results

- Offer Save Search Results as CSV in either mode only for a complete,
  current advanced result with at least one match. Capture the result at
  the user's save action. A pending, cleared, invalid, unavailable,
  superseded or empty result cannot initiate export. Later edits do not
  substitute another result into an already opened save dialog.
- Save all matched rows in definition pre-order independent of mode, result
  cursor, displayed columns, List sort and Flow scope. Output fixed UTF-8
  columns `Index`, `Unit Name`, `Absolute Path`, `Unit Type` using the
  existing CSV quoting and line break convention. In the search report
  prefix spreadsheet formula-like unit-name or path cells with an
  apostrophe before quoting. Omit query text and parameter values. Reject
  output over 4 MiB UTF-8 before constructing the report or dispatching
  a save request, with localized feedback.
- Preserve both ordinary List CSV actions and their visible-row and
  visible-column contract. The results report ignores the List matches
  filter and any other List filters, whereas ordinary Copy and Save CSV
  include the visible List rows with the user's filter settings.

## Compatibility and non-goals

- Preserve desktop and web extension hosts, the VS Code 1.75 minimum,
  standalone List/Flow behavior, and Phase 3 literal and regex search.
- Keep queries, field values, profile names, history, unit paths and
  definition text out of telemetry. Existing cataloged events that contain
  no search or definition data retain their behavior.
- The feature operates on one open definition in one Unified Viewer.
  Cross-document search, definition edits, writeback, runtime inference,
  separate advanced UI in legacy standalone viewers, and Phase 5
  multiple-panel or legacy-retirement work are outside its scope.
