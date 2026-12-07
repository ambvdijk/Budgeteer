export const periods = ['weekly', 'monthly', 'quarterly', 'yearly'] as const;
export const groups = ['income', ...periods] as const;
export type Period = (typeof periods)[number];
export type Group = (typeof groups)[number];
export interface Row { id: string; description: string; amount: string }
export type RowField = 'description' | 'amount';
export interface SortPreference { field: RowField; direction: 'ascending' | 'descending' }
export interface Budget {
  version: 1;
  tables: Record<Group, Row[]>;
  sorting: Record<Group, SortPreference | null>;
}
export interface Money { numerator: bigint; denominator: bigint }
export interface Decimal { coefficient: bigint; places: number }

export const labels: Record<Group, string> = {
  income: 'Inkomsten', weekly: 'Wekelijks', monthly: 'Maandelijks',
  quarterly: 'Per kwartaal', yearly: 'Jaarlijks',
};

export function newRow(): Row {
  return { id: crypto.randomUUID(), description: '', amount: '' };
}

export function hasContent(row: Row): boolean {
  return Boolean(row.description.trim() || row.amount.trim());
}

export function createBudget(): Budget {
  return {
    version: 1,
    tables: Object.fromEntries(groups.map(group => [group, [newRow()]])) as Budget['tables'],
    sorting: { income: null, weekly: null, monthly: null, quarterly: null, yearly: null },
  };
}

export function cycleBudgetSort(budget: Budget, group: Group, field: RowField): Budget {
  const previous = budget.sorting[group];
  const next: SortPreference | null = previous?.field !== field
    ? { field, direction: 'ascending' }
    : previous.direction === 'ascending' ? { field, direction: 'descending' } : null;
  return { ...budget, sorting: { ...budget.sorting, [group]: next } };
}

export function editBudgetRow(budget: Budget, group: Group, id: string, field: RowField, value: string): Budget {
  const rows = budget.tables[group].map(row => row.id === id ? { ...row, [field]: value } : row);
  if (hasContent(rows[rows.length - 1])) rows.push(newRow());
  return { ...budget, tables: { ...budget.tables, [group]: rows } };
}

export function removeEmptyRow(budget: Budget, group: Group, id: string): Budget {
  const rows = budget.tables[group];
  const index = rows.findIndex(row => row.id === id);
  // Keep the trailing entry row, and retain partially completed rows.
  if (index < 0 || hasContent(rows[index]) || index === rows.length - 1) return budget;
  return { ...budget, tables: { ...budget.tables, [group]: rows.filter(row => row.id !== id) } };
}

// Keep the decimal as text in storage; never pass user amounts through Number.
export function parseAmount(raw: string): Decimal | null {
  const value = raw.trim();
  if (!value) return { coefficient: 0n, places: 0 };
  if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(value)) return null;
  const [whole, fraction = ''] = value.replace(',', '.').split('.');
  return { coefficient: BigInt((whole || '0') + fraction), places: fraction.length };
}

export function calculate(budget: Budget): BudgetTotals {
  let invalidCount = 0;
  let places = 0;
  const parsed = groups.map(group => budget.tables[group].map(row => {
    const value = parseAmount(row.amount);
    if (!value) invalidCount++;
    else places = Math.max(places, value.places);
    return value;
  }));
  const scale = 10n ** BigInt(places);
  const totals = Object.fromEntries(groups.map((group, index) => [group, parsed[index].reduce(
    (sum, value) => sum + (value ? value.coefficient * 10n ** BigInt(places - value.places) : 0n), 0n,
  )])) as Record<Group, bigint>;
  // A common denominator of 12 retains recurring thirds exactly, too.
  const denominator = scale * 12n;
  const monthly: Record<Period, Money> = {
    weekly: { numerator: totals.weekly * 52n, denominator },
    monthly: { numerator: totals.monthly * 12n, denominator },
    quarterly: { numerator: totals.quarterly * 4n, denominator },
    yearly: { numerator: totals.yearly, denominator },
  };
  const expenses = { numerator: periods.reduce((sum, period) => sum + monthly[period].numerator, 0n), denominator };
  const income = { numerator: totals.income * 12n, denominator };
  return {
    monthly, expenses, income, invalidCount,
    remainder: { numerator: income.numerator - expenses.numerator, denominator },
    native: Object.fromEntries(groups.map(group => [group, { numerator: totals[group], denominator: scale }])) as Record<Group, Money>,
  };
}

export interface BudgetTotals {
  monthly: Record<Period, Money>;
  expenses: Money;
  income: Money;
  invalidCount: number;
  remainder: Money;
  native: Record<Group, Money>;
}

const integerFormat = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });
export function formatMoney(value: Money): string {
  const negative = value.numerator < 0n;
  const absolute = negative ? -value.numerator : value.numerator;
  const cents = (absolute * 100n * 2n + value.denominator) / (value.denominator * 2n);
  const sign = negative && cents !== 0n ? '−' : '';
  return `${sign}€ ${integerFormat.format(cents / 100n)},${String(cents % 100n).padStart(2, '0')}`;
}

export function displayAmount(raw: string): string {
  if (!raw.trim()) return '';
  const value = parseAmount(raw);
  if (!value) return raw;
  return formatMoney({ numerator: value.coefficient, denominator: 10n ** BigInt(value.places) }).replace(/^€ /, '');
}

export function serializeBudget(budget: Budget): string {
  return JSON.stringify({
    version: 1,
    sorting: budget.sorting,
    tables: Object.fromEntries(groups.map(group => [group, budget.tables[group].filter(hasContent)])),
  }, null, 2);
}

export function deserializeBudget(text: string): Budget {
  const data: unknown = JSON.parse(text);
  if (!data || typeof data !== 'object' || !('version' in data) || data.version !== 1 ||
      !('tables' in data) || !data.tables || typeof data.tables !== 'object') {
    throw new Error('Dit bestand is geen ondersteunde huishoudbegroting (versie 1).');
  }
  const tables = data.tables as Record<string, unknown>;
  const result = createBudget();
  for (const group of groups) {
    const rows = tables[group];
    if (!Array.isArray(rows) || !rows.every((row: unknown) => row !== null && typeof row === 'object' &&
      'description' in row && typeof row.description === 'string' && 'amount' in row && typeof row.amount === 'string')) {
      throw new Error(`Ongeldige tabel: ${labels[group]}. Beschrijvingen en bedragen moeten tekst zijn.`);
    }
    // Invalid numeric drafts are valid saved data: retain them with the same UI warning.
    result.tables[group] = rows.map(row => ({ id: crypto.randomUUID(), description: row.description, amount: row.amount })).filter(hasContent);
    result.tables[group].push(newRow());
  }
  // Sorting is additive in version 1; older backups retain their entry order.
  if ('sorting' in data) {
    if (!data.sorting || typeof data.sorting !== 'object' || Array.isArray(data.sorting)) {
      throw new Error('Ongeldige sorteervoorkeuren.');
    }
    const sorting = data.sorting as Record<string, unknown>;
    for (const group of groups) {
      if (!(group in sorting)) continue;
      const preference = sorting[group];
      if (preference === null) continue;
      if (!preference || typeof preference !== 'object' ||
          !('field' in preference) || (preference.field !== 'description' && preference.field !== 'amount') ||
          !('direction' in preference) || (preference.direction !== 'ascending' && preference.direction !== 'descending')) {
        throw new Error(`Ongeldige sorteervoorkeur voor ${labels[group]}.`);
      }
      result.sorting[group] = { field: preference.field, direction: preference.direction };
    }
  }
  return result;
}
