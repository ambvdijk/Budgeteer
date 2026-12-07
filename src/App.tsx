import { BudgetHeader } from './BudgetHeader.tsx';
import { BudgetOverview } from './BudgetOverview.tsx';
import { BudgetStatus, StorageRecovery } from './BudgetStatus.tsx';
import { ImportDialog } from './ImportDialog.tsx';
import { useBudget } from './useBudget.ts';
import { useBudgetBackup } from './useBudgetBackup.ts';
import styles from './App.module.scss';

export default function App() {
  const { budget, totals, loaded, saveError, edit, leave, sort, retrySave, replace } = useBudget();
  const backup = useBudgetBackup(replace);

  return (
    <main className={styles.householdOverview}>
      <BudgetHeader
        canExport={budget !== null}
        onExport={() => {
          if (budget) backup.exportFile(budget);
        }}
        onImport={backup.importFile}
      />
      <BudgetStatus
        hasBudget={budget !== null}
        saveError={saveError}
        importError={backup.error}
        notice={backup.notice}
        onRetrySave={retrySave}
      />
      {!budget && <StorageRecovery error={loaded.error} raw={loaded.raw} />}
      {budget && totals && (
        <>
          <BudgetOverview
            budget={budget}
            totals={totals}
            onEdit={(group, id, field, value) => {
              edit(group, id, field, value);
              backup.clearNotice();
            }}
            onLeave={leave}
            onSort={sort}
          />
          <footer className={styles.pageFooter}>
            <p>Bedragen worden alleen op het scherm afgerond. Rekenwerk en back-ups behouden de volledige precisie.</p>
            <p>
              <strong>Je gegevens blijven in deze browser.</strong>{' '}
              Je financiële gegevens blijven privé: deze app verstuurt ze niet naar een server.{' '}
              Maak regelmatig een export: browsergegevens wissen verwijdert ook je begroting.
            </p>
          </footer>
        </>
      )}
      {backup.candidate && (
        <ImportDialog
          candidate={backup.candidate}
          onCancel={backup.cancelImport}
          onConfirm={backup.confirmImport}
        />
      )}
    </main>
  );
}
