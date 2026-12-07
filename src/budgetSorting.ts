import { hasContent, parseAmount, type Row, type SortPreference } from './budget.ts';

const descriptions = new Intl.Collator('nl-NL', { sensitivity: 'base' });

export function sortBudgetRows(rows: Row[], sorting: SortPreference | null): Row[] {
  if (!sorting) return rows;
  const direction = sorting.direction === 'ascending' ? 1 : -1;

  // Decorate once: don't repeatedly parse arbitrary-precision amounts in the comparator.
  return rows.map(row => ({
    row,
    blank: !hasContent(row),
    amount: sorting.field === 'amount' && row.amount.trim() ? parseAmount(row.amount) : null,
  })).sort((left, right) => {
    // Entry rows stay at the bottom in both directions. Equal keys retain entry order.
    if (left.blank !== right.blank) return left.blank ? 1 : -1;
    if (sorting.field === 'description') {
      const a = left.row.description.trim();
      const b = right.row.description.trim();
      if (!a !== !b) return a ? -1 : 1;
      return direction * descriptions.compare(a, b);
    }
    const a = left.amount;
    const b = right.amount;
    // Empty and invalid amounts remain editable, after valid numeric values.
    if (!a || !b) return a ? -1 : b ? 1 : 0;
    const places = Math.max(a.places, b.places);
    const difference = a.coefficient * 10n ** BigInt(places - a.places)
      - b.coefficient * 10n ** BigInt(places - b.places);
    return direction * (difference < 0n ? -1 : difference > 0n ? 1 : 0);
  }).map(({ row }) => row);
}
