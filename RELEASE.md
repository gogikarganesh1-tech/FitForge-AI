# FitForge AI 1.1 · Premium Edition
17 December 2026

## Changelog

- Refined dark and light themes, translucent panels, typography, theme-aware chart colours and responsive navigation. Added animated progress, chart and modal transitions, a loading placeholder and reduced-motion rules.
- Added separate sample and personal journals, backup import, restore preview, temporary undo, confirmation for clearing personal entries and recovery controls for failed writes.
- Expanded the catalogue from 27 to 160 foods. Added serving conversions, searchable categories, Telugu household dishes, price presets, pantry search, bulk selection and additional day templates.
- Added illustrated workout cards, equipment location and difficulty filters, per-set records, a rest countdown, completion summary and workout history.
- Added 90-day reports, daily energy, protein and water charts, workout calendar and weekly totals. Existing date navigation, weight chart, meal logging and rules-based coach remain.
- Split the client into data, journal, training, insights and view scripts. The local launcher uses port 5051 for side-by-side testing. Updated the PWA asset cache. The two original dashboard pictures now total about 300 KiB as WebP, down from roughly 5.2 MiB of PNG files.
- No new accounts, cloud sync, external AI, posture detection, payments, social features or advertising.

## Bug report

| Issue in 1.0 | Resolution in 1.1 |
| --- | --- |
| Reset could erase personal and example data together | Sample changes stay in a separate tab session. Personal clear requires typing CLEAR. Existing mixed imports are preserved. |
| Save notice appeared before server confirmation | Notify after success and expose pending changes on failure. |
| A failed request prevented later saves | Retain the latest pending snapshot and offer retry. Conflicting edits require export and reload. |
| Overlapping saves from multiple tabs | Check the SQLite revision, compare browser snapshots and use browser locks when available. |
| Finished sessions lost the elapsed duration | Commit elapsed milliseconds and checked set values. Keep unknown past times explicitly unknown. |
| Dashboard showed oldest records | Reverse the display after assigning stable edit indices. |
| Profile changes could save mismatched macros | Calculate the matching calorie value and validate before submitting. |
| Double submission and accidental removals | Guard detached or closed forms and confirm deletion. |
| Backups could only be downloaded | Validate both legacy and expanded layouts, reject malformed input and offer a reversible replacement. |
| Small-screen friction | Label tablet controls, reposition the workout selector, prevent weight label wrapping and float phone navigation above the safe area. |

## Test report

36 automated checks passed, zero failed in the final local run.

| Suite | Passed | Coverage |
| --- | ---: | --- |
| Flask / SQLite | 9 | Assets, isolation, round trip, stale revision, invalid records, request size, origin and privacy headers |
| Planner | 7 | Budget caps, vegetarian preferences, pantry exclusions, catalogue sanity, serving arithmetic and calendar boundaries |
| DOM and state | 20 | Sample separation, editing, custom food escaping, units, duplicate submit, profile validation, dates, water, history, filters, coach, planner, timers, rest, completion, import, export, undo, retry, conflicting writes and simulated midnight |

The browser review used Chromium with frame widths of 320, 390, 580, 768, 820, 926, 1024, 1080, 1200, 1366, 1440 and 1920 CSS pixels. The six main views showed no page-level horizontal overflow in that sweep. Scrollbars can reduce the inner width. Checked both themes, the comparison controls, sample switching, workout completion, paused timer and set restoration after refresh, and the 90-day report. Corrected the narrow-screen workout control and the final chart label during review.

The new soya double portion initially broke an assumption in a test that only one free serving option could exist. The updated test verifies both serving quantities and their prices and protein.

### Limits

- The desktop launcher is supplied for Windows. Automated tests ran on Linux with Flask's test client and temporary SQLite files. No real Windows installation or hardware phone was tested.
- Network and storage failures were simulated. No physical offline installation, OS suspend cycle, browser storage eviction, real-device frame-rate measurement or exhaustive browser compatibility test was performed.
- DOM tests exercise representative controls using synthetic data. They do not certify every possible sequence, input or screen reader interaction. No formal security or accessibility certification was performed.
- Imported legacy records may include samples. Backup restore replaces the current book. Temporary undo is lost after switching journals, reloading or replacing the book again.
- Food values are illustrative estimates. The recipe estimates have not been independently verified against individual household preparations. No invented history is added to an empty personal journal.
