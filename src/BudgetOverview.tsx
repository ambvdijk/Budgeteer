import { formatMoney, labels, periods, type Budget, type BudgetTotals } from './budget.ts';
import { BudgetTable, type BudgetEditing } from './BudgetTable.tsx';
import styles from './BudgetOverview.module.scss';

interface BudgetOverviewProps extends BudgetEditing {
  budget: Budget;
  totals: BudgetTotals;
}

const conversions = [
  { period: 'weekly', formula: '× 52 ÷ 12' },
  { period: 'quarterly', formula: '÷ 3' },
  { period: 'yearly', formula: '÷ 12' },
] as const;

export function BudgetOverview({ budget, totals, onEdit, onLeave, onSort }: BudgetOverviewProps) {
  const deficit = totals.remainder.numerator < 0n;

  return (
    <>
      {totals.invalidCount > 0 && (
        <p className={styles.errorBanner} role="alert">
          Onvolledig: controleer bedragen. {totals.invalidCount} {totals.invalidCount === 1 ? 'bedrag telt' : 'bedragen tellen'} niet mee in de totalen.
        </p>
      )}
      <div className={styles.budgetGrid}>
        <BudgetTable className={styles.income} group="income" rows={budget.tables.income} total={totals.native.income} sorting={budget.sorting.income} onEdit={onEdit} onLeave={onLeave} onSort={onSort} />
        <section className={styles.conversions} aria-labelledby="conversions-heading">
          <p className={styles.eyebrow}>Alles op dezelfde schaal</p>
          <h2 className={styles.heading} id="conversions-heading">Naar maandbedragen</h2>
          <dl className={styles.figures}>
            {conversions.map(({ period, formula }) => (
              <div className={styles.figureRow} key={period}>
                <dt className={styles.figureLabel}>{labels[period]} <small className={styles.formula}>{formula}</small></dt>
                <dd className={styles.figureAmount}>{formatMoney(totals.monthly[period])}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.tableHint}>Gemiddeld per maand, niet wanneer je betaalt.</p>
        </section>
        <section className={styles.summary} aria-labelledby="summary-heading">
          <p className={styles.summaryEyebrow}>Het totaalplaatje</p>
          <h2 className={styles.heading} id="summary-heading">Jouw maand</h2>
          <dl className={styles.monthlyFigures}>
            <div className={styles.monthlyFigure}><dt className={styles.figureLabel}>Inkomsten</dt><dd className={styles.monthlyAmount}>{formatMoney(totals.income)}</dd></div>
            <div className={styles.monthlyFigure}><dt className={styles.figureLabel}>Uitgaven</dt><dd className={styles.monthlyAmount}>{formatMoney(totals.expenses)}</dd></div>
            <div className={styles.remainder}>
              <dt className={styles.remainderLabel}>{deficit ? 'Tekort per maand' : 'Over per maand'}</dt>
              <dd className={`${styles.remainderAmount} ${deficit ? styles.deficit : ''}`}>{formatMoney(totals.remainder)}</dd>
            </div>
          </dl>
          {totals.invalidCount > 0 && <p className={styles.summaryWarning}>Onvolledig: controleer bedragen</p>}
        </section>
        {periods.map(group => (
          <BudgetTable className={styles[group]} key={group} group={group} rows={budget.tables[group]} total={totals.native[group]} sorting={budget.sorting[group]} onEdit={onEdit} onLeave={onLeave} onSort={onSort} />
        ))}
      </div>
    </>
  );
}
