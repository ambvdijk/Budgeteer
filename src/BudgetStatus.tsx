import { downloadJson } from './browserFiles.ts';
import styles from './BudgetStatus.module.scss';

interface BudgetStatusProps {
  hasBudget: boolean;
  saveError: boolean;
  importError: string;
  notice: string;
  onRetrySave: () => void;
}

export function BudgetStatus({ hasBudget, saveError, importError, notice, onRetrySave }: BudgetStatusProps) {
  const status = saveError
    ? 'Opslaan mislukt — exporteer je begroting om niets te verliezen.'
    : hasBudget ? 'Automatisch opgeslagen in deze browser' : 'Opgeslagen gegevens niet beschikbaar';

  return (
    <>
      <div className={styles.statusBar}>
        <output className={saveError ? styles.saveError : styles.saved}>{status}</output>
        <span className={styles.budgetContext}>Eén begroting · EUR</span>
      </div>
      {saveError && (
        <p className={styles.errorBanner} role="alert">
          Je wijzigingen staan alleen in het geheugen. Controleer of browseropslag beschikbaar is.{' '}
          <button type="button" onClick={onRetrySave}>Opnieuw opslaan</button>
        </p>
      )}
      {importError && <p className={styles.errorBanner} role="alert">{importError}</p>}
      {notice && <output className={styles.notice}>{notice}</output>}
    </>
  );
}

export function StorageRecovery({ error, raw }: { error: string | null; raw: string | null }) {
  return (
    <section className={styles.recovery} role="alert">
      <h2 className={styles.recoveryHeading}>Je gegevens blijven beschermd</h2>
      <p className={styles.recoveryMessage}>{error}</p>
      {raw !== null && <button type="button" onClick={() => downloadJson(raw, 'huishoudboekje-herstel.json')}>Opgeslagen gegevens downloaden</button>}
      <p className={styles.recoveryGuidance}>Gebruik Importeren om een back-up te herstellen. Je kunt ook je browseropslag controleren en de pagina opnieuw laden.</p>
    </section>
  );
}
