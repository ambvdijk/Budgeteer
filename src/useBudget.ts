import { useMemo, useRef, useState } from 'react';
import { calculate, cycleBudgetSort, editBudgetRow, removeEmptyRow, type Budget, type Group, type RowField } from './budget.ts';
import { loadBudget, saveBudget } from './storage.ts';

export function useBudget() {
  const [loaded] = useState(loadBudget);
  const [budget, setBudget] = useState<Budget | null>(loaded.budget);
  const [saveError, setSaveError] = useState(false);
  const currentBudget = useRef(loaded.budget);
  const totals = useMemo(() => budget ? calculate(budget) : null, [budget]);

  function persist(value: Budget) {
    try {
      saveBudget(value);
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }

  function replace(value: Budget) {
    if (value === currentBudget.current) return;
    currentBudget.current = value;
    setBudget(value);
    persist(value);
  }

  function edit(group: Group, id: string, field: RowField, value: string) {
    const current = currentBudget.current;
    if (current) replace(editBudgetRow(current, group, id, field, value));
  }

  function leave(group: Group, id: string) {
    const current = currentBudget.current;
    if (current) replace(removeEmptyRow(current, group, id));
  }

  function sort(group: Group, field: RowField) {
    const current = currentBudget.current;
    if (current) replace(cycleBudgetSort(current, group, field));
  }

  function retrySave() {
    const current = currentBudget.current;
    if (current) persist(current);
  }

  return { budget, totals, loaded, saveError, edit, leave, sort, retrySave, replace };
}
