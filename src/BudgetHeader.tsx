import { useRef } from 'react';
import styles from './BudgetHeader.module.scss';

interface BudgetHeaderProps {
  canExport: boolean;
  onExport: () => void;
  onImport: (file: File) => Promise<void>;
}

export function BudgetHeader({ canExport, onExport, onImport }: BudgetHeaderProps) {
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <header className={styles.pageHeader}>
      <div className={styles.heading}>
        <p className={styles.eyebrow}>Grip op je geld</p>
        <h1 className={styles.title}>Huishoudboekje<span className={styles.titleAccent}>.</span></h1>
        <p className={styles.subtitle}>Je vaste inkomsten en uitgaven, helder op een rij.</p>
      </div>
      <div className={styles.toolbar}>
        <button className={styles.toolbarButton} type="button" disabled={!canExport} onClick={onExport}>↓ Exporteren</button>
        <button className={styles.toolbarButton} type="button" onClick={() => fileInput.current?.click()}>↑ Importeren</button>
        <input
          ref={fileInput}
          className={styles.srOnly}
          type="file"
          accept=".json,application/json"
          aria-label="JSON-back-up kiezen"
          tabIndex={-1}
          onChange={event => {
            const file = event.target.files?.[0];
            if (file) void onImport(file);
            event.target.value = '';
          }}
        />
      </div>
    </header>
  );
}
