import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculate, createBudget, cycleBudgetSort, deserializeBudget, displayAmount, editBudgetRow, formatMoney, groups, newRow, parseAmount, serializeBudget, type Budget, type Group, type Row } from './budget.ts';
import { sortBudgetRows } from './budgetSorting.ts';

function add(budget: Budget, group: Group, amount: string, description = '') {
  budget.tables[group].push({ ...newRow(), amount, description });
}

test('comma and dot decimals retain all digits, including beyond Number precision', () => {
  const coefficient = 123456789012345678901234567890123456789n;
  assert.deepEqual(parseAmount('12345678901234567890,1234567890123456789'), { coefficient, places: 19 });
  assert.deepEqual(parseAmount('12345678901234567890.1234567890123456789'), { coefficient, places: 19 });
  assert.deepEqual(parseAmount(',125'), { coefficient: 125n, places: 3 });
  assert.deepEqual(parseAmount('  '), { coefficient: 0n, places: 0 });
  assert.deepEqual(parseAmount('0'), { coefficient: 0n, places: 0 });
});

test('negative, grouped, exponent, partial and malformed amounts are invalid', () => {
  for (const raw of ['-1', '1.234,56', '1,234.56', '1 234', '1e3', 'NaN', 'Infinity', '.', '1,', '€12', '+1']) {
    assert.equal(parseAmount(raw), null, raw);
  }
  assert.deepEqual(parseAmount('1.234'), { coefficient: 1234n, places: 3 });
});

test('weekly, monthly, quarterly and yearly costs contribute to monthly remainder', () => {
  const budget = createBudget();
  add(budget, 'income', '3000');
  add(budget, 'weekly', '100');
  add(budget, 'monthly', '1200');
  add(budget, 'quarterly', '300');
  add(budget, 'yearly', '1200');
  const result = calculate(budget);
  assert.equal(formatMoney(result.monthly.weekly), '€ 433,33');
  assert.equal(formatMoney(result.monthly.quarterly), '€ 100,00');
  assert.equal(formatMoney(result.monthly.yearly), '€ 100,00');
  assert.equal(formatMoney(result.expenses), '€ 1.833,33');
  assert.equal(formatMoney(result.remainder), '€ 1.166,67');
});

test('rounds display only: fractional cents from separate periods accumulate', () => {
  const budget = createBudget();
  add(budget, 'monthly', '0.004');
  add(budget, 'yearly', '0.048');
  const result = calculate(budget);
  assert.equal(formatMoney(result.monthly.monthly), '€ 0,00');
  assert.equal(formatMoney(result.monthly.yearly), '€ 0,00');
  assert.equal(formatMoney(result.expenses), '€ 0,01');
  assert.equal(formatMoney(result.remainder), '−€ 0,01');
});

test('retains exact thirds and large values through aggregation', () => {
  const budget = createBudget();
  add(budget, 'income', '9007199254740993.000000000000000001');
  add(budget, 'monthly', '9007199254740993');
  add(budget, 'quarterly', '1');
  add(budget, 'yearly', '8');
  const result = calculate(budget);
  assert.equal(result.expenses.numerator, 9007199254740994n * result.expenses.denominator);
  assert.equal(formatMoney(result.remainder), '−€ 1,00');
});

test('rounds half cents consistently and avoids displaying negative zero', () => {
  assert.equal(displayAmount('1.005'), '1,01');
  assert.equal(displayAmount('999.999'), '1.000,00');
  assert.equal(formatMoney({ numerator: -4n, denominator: 1000n }), '€ 0,00');
  assert.equal(displayAmount(''), '');
});

test('unnamed amounts count, blank amounts are zero, invalid drafts are excluded', () => {
  const budget = createBudget();
  add(budget, 'monthly', '10');
  add(budget, 'monthly', '', 'Incomplete expense');
  add(budget, 'monthly', '-5');
  add(budget, 'income', 'wrong');
  const result = calculate(budget);
  assert.equal(result.invalidCount, 2);
  assert.equal(formatMoney(result.expenses), '€ 10,00');
  assert.equal(formatMoney(result.remainder), '−€ 10,00');
});

test('export/import preserves full decimal text, unfinished descriptions and invalid amounts', () => {
  const budget = createBudget();
  add(budget, 'income', '00123,0000000000000000001', 'Loon');
  add(budget, 'weekly', '0', '');
  add(budget, 'monthly', '', 'Nog invullen');
  add(budget, 'quarterly', '-2', 'Corrigeren');
  const text = serializeBudget(budget);
  const imported = deserializeBudget(text);
  const project = (value: Budget) => groups.map(group => value.tables[group]
    .filter(row => row.description.trim() || row.amount.trim())
    .map(({ description, amount }) => ({ description, amount })));
  assert.deepEqual(project(imported), project(budget));
  assert.equal(calculate(imported).invalidCount, 1);
  for (const group of groups) {
    assert.deepEqual(imported.tables[group].at(-1)?.amount, '');
    assert.deepEqual(imported.tables[group].at(-1)?.description, '');
  }
});

test('rejects invalid imports without modifying the current budget', () => {
  const budget = createBudget();
  add(budget, 'income', '2500');
  const before = serializeBudget(budget);
  const valid = JSON.parse(before);
  for (const text of ['{', 'null', '[]', '{}', JSON.stringify({ ...valid, version: 2 }),
    JSON.stringify({ ...valid, tables: { ...valid.tables, yearly: undefined } }),
    JSON.stringify({ ...valid, tables: { ...valid.tables, monthly: [{ description: 'Rent', amount: 1000 }] } })]) {
    assert.throws(() => deserializeBudget(text));
    assert.equal(serializeBudget(budget), before);
  }
});

test('each table and column cycles ascending, descending, then entry order independently', () => {
  for (const group of groups) {
    for (const field of ['description', 'amount'] as const) {
      const original = createBudget();
      const ascending = cycleBudgetSort(original, group, field);
      assert.deepEqual(ascending.sorting[group], { field, direction: 'ascending' });
      for (const other of groups.filter(value => value !== group)) assert.equal(ascending.sorting[other], null);
      const descending = cycleBudgetSort(ascending, group, field);
      assert.deepEqual(descending.sorting[group], { field, direction: 'descending' });
      const unsorted = cycleBudgetSort(descending, group, field);
      assert.equal(unsorted.sorting[group], null);
      assert.equal(unsorted.tables, original.tables);
      const switched = cycleBudgetSort(descending, group, field === 'amount' ? 'description' : 'amount');
      assert.equal(switched.sorting[group]?.direction, 'ascending');
    }
  }
});

test('description sorting is stable, keeps blank entry rows last, and never changes entry order', () => {
  const rows: Row[] = [
    { ...newRow(), description: 'Zorg', amount: '10' },
    { ...newRow(), description: 'Appels', amount: '2' },
    { ...newRow(), description: 'appels', amount: '3' },
    newRow(),
  ];
  assert.deepEqual(sortBudgetRows(rows, { field: 'description', direction: 'ascending' }), [rows[1], rows[2], rows[0], rows[3]]);
  assert.deepEqual(sortBudgetRows(rows, { field: 'description', direction: 'descending' }), rows);
  assert.equal(sortBudgetRows(rows, null), rows);
  assert.deepEqual(rows.map(row => row.description), ['Zorg', 'Appels', 'appels', '']);
});

test('amount sorting compares full numeric precision, not strings or rounded displays', () => {
  const amounts = ['10', '2', '1,000000000000000002', '1.000000000000000001', '2.00', 'wrong', ''];
  const rows = amounts.map(amount => ({ ...newRow(), description: 'Post', amount }));
  const blank = newRow();
  rows.push(blank);
  assert.deepEqual(sortBudgetRows(rows, { field: 'amount', direction: 'ascending' }), [rows[3], rows[2], rows[1], rows[4], rows[0], rows[5], rows[6], blank]);
  assert.deepEqual(sortBudgetRows(rows, { field: 'amount', direction: 'descending' }), [rows[0], rows[1], rows[4], rows[2], rows[3], rows[5], rows[6], blank]);
});

test('adding or editing while sorted retains underlying entry order and a trailing entry row', () => {
  let budget = createBudget();
  const first = budget.tables.weekly[0].id;
  budget = editBudgetRow(budget, 'weekly', first, 'description', 'Zorg');
  budget = cycleBudgetSort(budget, 'weekly', 'description');
  const second = budget.tables.weekly[1].id;
  budget = editBudgetRow(budget, 'weekly', second, 'description', 'Appels');
  assert.deepEqual(sortBudgetRows(budget.tables.weekly, budget.sorting.weekly).map(row => row.description), ['Appels', 'Zorg', '']);
  budget = editBudgetRow(budget, 'weekly', first, 'description', 'Boodschappen');
  assert.deepEqual(budget.tables.weekly.map(row => row.description), ['Boodschappen', 'Appels', '']);
});

test('backup restores independent sort preferences and original insertion order', () => {
  let budget = createBudget();
  add(budget, 'weekly', '10', 'Zorg');
  add(budget, 'weekly', '2', 'Appels');
  budget = cycleBudgetSort(budget, 'weekly', 'description');
  budget = cycleBudgetSort(cycleBudgetSort(budget, 'income', 'amount'), 'income', 'amount');
  const restored = deserializeBudget(serializeBudget(budget));
  assert.deepEqual(restored.sorting, budget.sorting);
  assert.deepEqual(restored.tables.weekly.map(row => row.description), ['Zorg', 'Appels', '']);
  assert.deepEqual(sortBudgetRows(restored.tables.weekly, restored.sorting.weekly).map(row => row.description), ['Appels', 'Zorg', '']);
  const legacy = JSON.parse(serializeBudget(budget));
  delete legacy.sorting;
  assert.deepEqual(deserializeBudget(JSON.stringify(legacy)).sorting, createBudget().sorting);
});

test('invalid saved sort preferences are rejected instead of silently applied', () => {
  const data = JSON.parse(serializeBudget(createBudget()));
  for (const sorting of [null, [], 'amount', { weekly: { field: 'unknown', direction: 'ascending' } }, { yearly: { field: 'amount', direction: 'other' } }]) {
    assert.throws(() => deserializeBudget(JSON.stringify({ ...data, sorting })));
  }
});
