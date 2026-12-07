import { useEffect, useRef } from 'react';
import type { ImportCandidate } from './useBudgetBackup.ts';
import styles from './ImportDialog.module.scss';

interface ImportDialogProps {
  candidate: ImportCandidate;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ImportDialog({ candidate, onCancel, onConfirm }: ImportDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className={styles.importDialog} aria-labelledby="import-title" aria-describedby="import-description" onCancel={onCancel}>
      <p className={styles.eyebrow}>Back-up importeren</p>
      <h2 id="import-title" className={styles.title}>Huidige begroting vervangen?</h2>
      <p id="import-description" className={styles.description}>
        <strong>{candidate.name}</strong> vervangt alle huidige inkomsten en uitgaven. Dit kan niet ongedaan worden gemaakt.
        Exporteer eerst je huidige begroting als je die wilt bewaren.
      </p>
      <div className={styles.dialogActions}>
        <button type="button" onClick={onCancel} autoFocus>Annuleren</button>
        <button type="button" className={styles.dangerButton} onClick={onConfirm}>Alles vervangen</button>
      </div>
    </dialog>
  );
}
