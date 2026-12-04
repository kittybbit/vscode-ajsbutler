# Feature Specification: Unit List Display Profiles

## Purpose

Let users switch the JP1/AJS3 unit list to the columns relevant to a review
or investigation in one action. Users can continue adjusting individual
columns with the existing column selector.

## Source

- The user's [feature proposal](chatgpt-conversation://6b06ed52-17a8-83e8-867a-586ae2c6cb07)
  describes purpose-specific views in its fourth recommendation.
- The current [unit list](../../../requirements/use-cases/uc-view-unit-list.md)
  and [CSV export](../../../requirements/use-cases/uc-export-unit-list-csv.md)
  use cases define the underlying list and export behavior.

## Requirements and acceptance

- **PROFILES-01**: Users can apply six built-in profiles from the unit list.
  Each profile always displays the unit name, upper unit's complete name, and
  unit type. The table keeps its existing column order.

  <!-- markdownlint-disable MD013 MD060 -->

  | Profile                       | Purpose and representative existing columns                                        |
  | ----------------------------- | ---------------------------------------------------------------------------------- |
  | Basic information             | Identify units and review comments                                                 |
  | Execution environment         | Check the execution agent, user, working path, and environment settings            |
  | Abnormal completion and retry | Check end judgment, retry enablement, return-code range, retry count, and interval |
  | Schedule                      | Check execution dates, start times, and start conditions                           |
  | Event jobs                    | Check event reception, file monitoring, and wait settings                          |
  | File transfer                 | Check source, destination, and auto-delete where applicable                        |

  <!-- markdownlint-enable MD013 MD060 -->

- **PROFILES-02**: Applying a built-in profile replaces column visibility with
  that profile's set. Reapplying it after manual edits restores its set. The
  existing individual and group column controls still work after application.
  Profile controls apply a set on demand. The column controls continue to
  show actual visibility after manual edits. Users can restore the existing
  all-columns default or hide all hideable columns. A compact profile choice,
  both bulk actions, and Close stay available while the individual column
  groups scroll. Applying a profile returns the choice to its prompt, keeps
  focus there, and supports reapplying the same profile after manual edits.
- **PROFILES-03**: The list opens with its existing default visibility. Applying
  a profile keeps the selected unit, current sort, search query, and tree
  context. Search continues to use the existing column visibility rules for
  result navigation and highlighting. Definition details and flow navigation
  remain available. The selector is operable by keyboard with localized
  labels and meaningful focus when the displayed columns change.
- **PROFILES-04**: Copy and save CSV use the currently visible exportable
  columns, in the existing display order, after profile application or manual
  adjustment. Export rules for header structure, values, and escaping remain
  the same.

## Decisions and impact

- Profiles select existing presentation column IDs. They use the current JP1/AJS3
  list projection, including its existing rules for absent values and unit
  applicability. For QUEUE and recovery QUEUE jobs, the file transfer profile
  shows supported source and destination values according to the current list
  contract. Auto-delete applies only where the current list supplies it.
- Regression coverage needs to exercise profile switching and manual control
  interaction, visible-column CSV export, and keyboard focus when a formerly
  visible column disappears. Preset IDs must resolve to existing columns.
- The unit-list use case and release notes need updating when the feature is
  delivered. The CSV use case already specifies that visibility determines
  export columns, so its contract stays current. The roadmap has no matching
  item before intake.

## Compatibility

The desktop and web unit lists provide the same profiles under the current
VS Code `^1.75.0` engine range. The list continues to use the existing JP1/AJS3
field values for local and imported definitions.

## Non-goals

- Follow-up candidates include creating, naming, saving, and sharing custom
  profiles and saving column order or sort settings.
- This feature does not persist the active profile across viewer reopens.
- New parsed fields, JP1/AJS3 parameter interpretation, schedule execution
  prediction, and a change to CSV export rules are outside the feature.
