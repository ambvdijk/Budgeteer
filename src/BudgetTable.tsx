import { useState, type KeyboardEvent } from 'react';
import { displayAmount, formatMoney, hasContent, labels, parseAmount, type Group, type Money, type Row, type RowField, type SortPreference } from './budget.ts';
import { sortBudgetRows } from './budgetSorting.ts';
import styles from './BudgetTable.module.scss';

export interface BudgetEditing {
  onEdit: (group: Group, id: string, field: RowField, value: string) => void;
  onLeave: (group: Group, id: string) => void;
  onSort: (group: Group, field: RowField) => void;
}

interface BudgetTableProps extends BudgetEditing {
  group: Group;
  rows: Row[];
  total: Money;
  sorting: SortPreference | null;
  className: string;
}

const badges: Record<Group, string> = {
  income: '€ / mnd', weekly: '€ / week', monthly: '€ / mnd',
  quarterly: '€ / kwartaal', yearly: '€ / jaar',
};

function navigateRows(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
  event.preventDefault();
  const row = event.currentTarget.closest('tr');
  const next = event.shiftKey ? row?.previousElementSibling : row?.nextElementSibling;
  next?.querySelector<HTMLInputElement>(`input[data-field="${event.currentTarget.dataset.field}"]`)?.focus();
}

export function BudgetTable({ group, rows, total, sorting, className, onEdit, onLeave, onSort }: BudgetTableProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const income = group === 'income';
  const visibleRows = sortBudgetRows(rows, sorting);

  return (
    <section className={`${styles.budgetTable} ${className}`} aria-labelledby={`${group}-heading`}>
      <header className={styles.tableHeading}>
        <div>
          <p className={styles.eyebrow}>{income ? 'Iedere maand' : 'Uitgaven'}</p>
          <h2 className={styles.heading} id={`${group}-heading`}>{labels[group]}</h2>
        </div>
        <span className={styles.periodBadge}>{badges[group]}</span>
      </header>
      <table className={styles.entryTable}>
        <caption className={styles.srOnly}>{labels[group]}: omschrijving en bedrag</caption>
        <colgroup><col /><col className={styles.amountColumn} /></colgroup>
        <thead>
          <tr>
            {(['description', 'amount'] as const).map(field => {
              const direction = sorting?.field === field ? sorting.direction : 'none';
              const next = direction === 'none' ? 'oplopend' : direction === 'ascending' ? 'aflopend' : 'invoervolgorde';
              const label = field === 'description' ? 'Omschrijving' : 'Bedrag (€)';
              return (
                <th key={field} className={styles.tableHeader} scope="col" aria-sort={direction}>
                  <button type="button" className={`${styles.sortButton} ${field === 'amount' ? styles.amountSort : ''}`} onClick={() => onSort(group, field)} aria-label={`${label}: sorteer ${next}`}>
                    {label} <span aria-hidden="true">{direction === 'ascending' ? '↑' : direction === 'descending' ? '↓' : '↕'}</span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {visibleRows.map((row, index) => {
            const invalid = parseAmount(row.amount) === null;
            const blank = !hasContent(row);
            const errorId = `${group}-${row.id}-error`;

            return (
              <tr key={row.id} onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) onLeave(group, row.id);
              }}>
                <td className={styles.entryCell}>
                  <input
                    aria-label={`${labels[group]}: omschrijving ${index + 1}`}
                    className={styles.entryInput}
                    data-field="description"
                    placeholder={blank ? '+ Omschrijving' : 'Omschrijving'}
                    value={row.description}
                    onChange={event => onEdit(group, row.id, 'description', event.target.value)}
                    onKeyDown={navigateRows}
                    autoComplete="off"
                  />
                </td>
                <td className={styles.entryCell}>
                  <input
                    aria-label={`${labels[group]}: bedrag ${index + 1}`}
                    data-field="amount"
                    className={`${styles.entryInput} ${styles.amountInput}`}
                    inputMode="decimal"
                    aria-invalid={invalid}
                    aria-describedby={invalid ? errorId : undefined}
                    placeholder="0,00"
                    value={editing === row.id ? row.amount : displayAmount(row.amount)}
                    onFocus={() => setEditing(row.id)}
                    onBlur={() => setEditing(null)}
                    onChange={event => onEdit(group, row.id, 'amount', event.target.value)}
                    onKeyDown={navigateRows}
                    autoComplete="off"
                  />
                  {invalid && <span id={errorId} className={styles.fieldError}>Positief bedrag; komma of punt, geen duizendtallen.</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className={styles.totals}><tr><th className={styles.totalLabel} scope="row">Totaal {income ? 'inkomsten' : ''}</th><td className={styles.totalAmount}>{formatMoney(total)}</td></tr></tfoot>
      </table>
      <p className={styles.tableHint}>Vul de lege regel in om iets toe te voegen.</p>
    </section>
  );
}
