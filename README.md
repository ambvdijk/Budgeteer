# Budgeteer

A household budget planner that shows what comes in, what goes out, and what remains each month. The interface is in Dutch and amounts are in euros.

Budgeteer plans recurring income and expenses. It does not record individual transactions, track payment dates, or connect to a bank.

## Your budget at a glance

- Record monthly income from one or more sources.
- Organize expenses into weekly, monthly, quarterly, and yearly tables.
- Enter a description and amount for each item.
- See weekly, quarterly, and yearly expenses expressed as monthly equivalents.
- See total monthly income, total average monthly expenses, and your monthly remainder. A shortfall is highlighted.

On wider screens, the four expense tables sit next to each other. On smaller screens, the layout adapts, placing the monthly summary first.

## Entering and editing items

Edit cells directly. Start typing in the blank bottom row to add an item; another blank row appears automatically. To remove an item, clear both its description and amount, then leave the row.

- **Tab / Shift+Tab:** move between cells.
- **Enter / Shift+Enter:** move down or up within the same column.
- An amount counts even without a description. An empty amount counts as zero.
- Unfinished entries are saved too.

Use either a comma or a dot as the decimal separator, without thousands separators. For example, `1234,56` and `1234.56` mean the same thing; `1.234` means 1.234 euros, not 1,234 euros.

Zero is allowed; negative income or expense entries are not. Invalid amounts remain available for correction but are excluded from totals. The summary warns when amounts need attention.

## Monthly calculations

| Expense period | Conversion to average monthly cost |
| -------------- | ---------------------------------- |
| Weekly         | Amount × 52 ÷ 12                   |
| Monthly        | Amount unchanged                   |
| Quarterly      | Amount ÷ 3                         |
| Yearly         | Amount ÷ 12                        |

Monthly remainder is monthly income minus all expenses converted to monthly costs. These are averages for budgeting, not a calendar of bills due.

Amounts display two decimal places. Editing reveals the full entered precision, which is retained in calculations and backups. Because rounding happens only for display, displayed subtotals may differ slightly from the displayed total.

## Sorting

Click **Omschrijving** or **Bedrag (€)** in any table to cycle through:

1. Ascending order.
2. Descending order.
3. Original entry order.

Each table has its own sorting preference. Amounts sort numerically using their full precision. The blank entry row stays at the bottom. Sorting preferences are saved and included in backups.

## Saving, privacy, and backups

Changes save automatically in the current browser. No account is needed, and the app does not send your financial entries to a server.

Your budget is specific to the browser profile and app address you use. It does not automatically synchronize between devices, browsers, or open tabs. Avoid editing the same budget in multiple tabs: one tab can overwrite another's changes.

Clearing site data removes the saved budget. Private browsing may discard it when the session ends. If saving fails, the app displays a warning; export your budget to avoid losing the changes.

- **Exporteren:** download a JSON backup containing your entries and sorting preferences.
- **Importeren:** choose a backup, then confirm replacement of the current budget. Invalid files are rejected without replacing your budget.

Import replaces everything; it does not merge budgets. Export the current budget first if you want to keep it. Export/import can also be used to switch between separate budgets or transfer one to another device.

Backups contain your financial information and are not encrypted by the app. Store and share them carefully. Browser-local storage does not protect against someone who has access to your browser profile or device.
