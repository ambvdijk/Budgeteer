import { useState } from 'react';
import { deserializeBudget, serializeBudget, type Budget } from './budget.ts';
import { downloadJson } from './browserFiles.ts';

export interface ImportCandidate {
  budget: Budget;
  name: string;
}

export function useBudgetBackup(replace: (budget: Budget) => void) {
  const [candidate, setCandidate] = useState<ImportCandidate | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function importFile(file: File) {
    setError('');
    setNotice('');
    try {
      const budget = deserializeBudget(await file.text());
      setCandidate({ budget, name: file.name });
    } catch (error) {
      setError(error instanceof SyntaxError
        ? 'Dit bestand bevat geen geldige JSON. Je begroting is niet gewijzigd.'
        : `Importeren mislukt. ${error instanceof Error ? error.message : 'Het bestand kon niet worden gelezen.'} Je begroting is niet gewijzigd.`);
    }
  }

  function confirmImport() {
    if (!candidate) return;
    replace(candidate.budget);
    setCandidate(null);
    setNotice('Back-up geïmporteerd. De vorige begroting is vervangen.');
  }

  function exportFile(budget: Budget) {
    downloadJson(serializeBudget(budget), `huishoudboekje-${new Date().toISOString().slice(0, 10)}.json`);
  }

  return {
    candidate, error, notice, importFile, exportFile, confirmImport,
    cancelImport: () => setCandidate(null),
    clearNotice: () => setNotice(''),
  };
}
