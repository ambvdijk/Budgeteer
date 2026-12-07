# Contributing to Budgeteer

## Development setup

Use Node.js 22.22.2 or a newer supported LTS release, npm, and a modern browser. Browser features include `BigInt`, `crypto.randomUUID()`, and native `<dialog>` elements. Serve the app on localhost or HTTPS so secure-context browser APIs are available.

```sh
git clone https://github.com/ambvdijk/Budgeteer.git
cd Budgeteer
npm ci
npm run dev
```

Open the address printed by Vite. Use the same hostname and port consistently: browser storage is origin-specific, so `localhost` and `127.0.0.1` do not share a budget.

## Stack and commands

The app uses React 19, TypeScript 7, Vite 8, Sass with CSS Modules, Oxlint, and Prettier. There is no backend or external state-management library. Exact dependency versions are recorded in `package-lock.json`; commit lockfile updates with dependency changes.

| Command                       | Purpose                                                                    |
| ----------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`                 | Start the development server with hot reload                               |
| `npm run check`               | Run TypeScript checking without emitting files                             |
| `npm run lint`                | Run Oxlint; warnings fail the command                                      |
| `npm run lint:fix`            | Apply available safe lint fixes                                            |
| `npm run format:styles`       | Format SCSS files under `src`                                              |
| `npm run format:styles:check` | Check SCSS formatting without changing files                               |
| `npm run format:md`           | Format Markdown files, excluding Git-ignored paths                         |
| `npm run format:md:check`     | Check Markdown formatting without changing files                           |
| `npm test`                    | Run `src/budget.test.ts` using Node's test runner and TypeScript stripping |
| `npm run build`               | Typecheck and build production assets into `dist`                          |
| `npm run preview`             | Serve the production build locally after building                          |

Oxlint configuration is in `.oxlintrc.json`. It enables TypeScript, Oxc, React, and JSX accessibility rules, including Hooks checks. TypeScript remains responsible for compiler diagnostics. The Prettier scripts target SCSS and Markdown files rather than the entire repository.

## Code organization

| File or area             | Responsibility                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| `src/main.tsx`           | React bootstrap and global stylesheet import                                                   |
| `src/App.tsx`            | Compose the page and connect budget and backup actions                                         |
| `src/budget.ts`          | Budget types, row operations, decimal parsing, calculations, formatting, and backup validation |
| `src/budgetSorting.ts`   | Stable, non-mutating display sorting                                                           |
| `src/useBudget.ts`       | React budget state, derived totals, and local save actions                                     |
| `src/storage.ts`         | Read and write the localStorage budget                                                         |
| `src/useBudgetBackup.ts` | File import candidates, confirmation, export, and feedback                                     |
| `src/browserFiles.ts`    | Download JSON using browser APIs                                                               |
| `src/BudgetTable.tsx`    | Editable cells, keyboard navigation, and sortable headers                                      |
| `src/BudgetOverview.tsx` | Expense layout, conversions, and monthly summary                                               |
| `src/BudgetHeader.tsx`   | Page header and file picker                                                                    |
| `src/BudgetStatus.tsx`   | Save/import feedback and storage recovery presentation                                         |
| `src/ImportDialog.tsx`   | Accessible replacement confirmation                                                            |
| `src/budget.test.ts`     | Domain calculation, validation, sorting, and backup regression tests                           |

Keep domain operations separate from React and browser I/O. Prefer focused components and plain functions over unnecessary abstractions. Keep the interface Dutch and user documentation focused on behavior; technical details belong here.

## Financial and editing invariants

- Store amounts as their original decimal strings, never floating-point `Number` values. Comma and dot input must retain the same meaning.
- Calculations use scaled `BigInt` coefficients and a common denominator of 12 times the decimal scale. This preserves fractional monthly conversions without rounding intermediate values.
- Round only for display. Neither backups nor sorting may lose entered precision.
- Blank amounts contribute zero. Invalid amounts remain saved as drafts but are excluded from totals and counted in the incomplete-summary warning.
- Preserve partially completed rows and a trailing blank entry row. Remove a fully cleared non-trailing row only after focus leaves it.
- Table arrays represent insertion order. Sorting must derive a separate display order, preserve ties, and keep blank entry rows last.
- Sorting cycles independently for each group: ascending, descending, then no sort. Selecting a different column starts ascending.

## Persistence and backup compatibility

The localStorage key is `huishoudboekje.budget.v1`. Keep it stable despite the package/repository rename, or provide an explicit migration so existing users do not lose access to their budget.

The version 1 JSON document contains:

- `version`: the literal `1`.
- `tables`: arrays for `income`, `weekly`, `monthly`, `quarterly`, and `yearly`. Each row includes string `description` and `amount` fields; serialized rows also carry their current `id`.
- `sorting`: per-group `null` or an object with `field` (`description` or `amount`) and `direction` (`ascending` or `descending`).

Imports regenerate row IDs, discard fully empty rows, and append a blank entry row. Older version 1 backups without sorting preferences are supported; missing preferences default to insertion order. Unknown versions and malformed tables or sorting preferences are rejected. Invalid numeric drafts are deliberately accepted as saved data so users can correct them after restoration.

Use the same serialization and validation for browser storage and file backups. Validate the entire import before offering replacement. Never overwrite unreadable saved data automatically. If the schema changes, preserve old backups through explicit migrations and regression coverage.

Saving happens synchronously from budget-changing actions, not from a render effect. Save failures must leave the editable in-memory budget available and show a warning. Cross-tab conflict handling is not implemented; do not describe the app as automatically synchronized.

## Styling conventions

- Use purpose-based class names and colocated `Component.module.scss` files, rather than utility classes or one shared component stylesheet.
- `src/styles/_tokens.scss` defines semantic CSS custom properties for colors, spacing, typography, targets, radii, and shadows.
- `src/styles/_shared.scss` provides focused Sass mixins and shared breakpoints. Import it with `@use`; do not introduce legacy Sass `@import`.
- `src/styles/global.scss` owns browser-wide foundations and loads the tokens once.
- Keep component responsiveness with its component. Overall grid placement belongs to `BudgetOverview.module.scss`; outer page spacing belongs to `App.module.scss`.
- Prefer low-specificity, purpose-named selectors. Avoid deep nesting and specificity escalation.
- Keep small text at least `0.75rem`, adequate text contrast, and controls at least 44 CSS pixels high. Table sort buttons fill their header cells.
- Preserve visible keyboard focus independently of invalid-input styling. Table focus outlines are inset to avoid clipping inside panels.

## Verification before a pull request

Run the checks relevant to the change. Before proposing a complete change, the available checks are:

```sh
npm run format:styles:check
npm run lint
npm run build
npm test
```

For behavior changes, add or update deterministic tests for consumer-visible edge cases. Keep calculations and backup round-trips exact. For UI changes, inspect the actual browser surface: automated domain tests do not verify layout, focus, file picking, or localStorage failures.

Useful browser checks include:

- Four columns above 1150px, two between 651px and 1150px, and one at 650px or below, with no horizontal scrolling.
- Tab/Shift+Tab and Enter/Shift+Enter navigation, editing invalid amounts, quick-add rows, and delayed removal of cleared rows.
- Independent sort cycles, stable ties, and entry order after removing a sort.
- Reload persistence, export/import precision, cancellation and confirmation, and restoring older backups.
- Visible keyboard focus, readable error messages, and an import dialog that fits narrow screens.

Use a separate origin or browser profile for manual tests rather than overwriting a real budget. Do not commit financial exports, environment secrets, generated `dist` assets, or `node_modules`. Keep pull requests focused and explain user-visible changes and the verification performed.
