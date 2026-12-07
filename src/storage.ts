import { createBudget, deserializeBudget, serializeBudget, type Budget } from './budget.ts';

export const storageKey = 'huishoudboekje.budget.v1';
export type LoadedBudget = { budget: Budget; error: null; raw: null } | { budget: null; error: string; raw: string | null };

export function loadBudget(): LoadedBudget {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(storageKey);
    return { budget: raw === null ? createBudget() : deserializeBudget(raw), error: null, raw: null };
  } catch {
    return { budget: null, raw, error: 'Je opgeslagen begroting kon niet worden geopend. We overschrijven niets. Download zo mogelijk je gegevens of importeer een geldige back-up.' };
  }
}

export function saveBudget(budget: Budget): void {
  localStorage.setItem(storageKey, serializeBudget(budget));
}
