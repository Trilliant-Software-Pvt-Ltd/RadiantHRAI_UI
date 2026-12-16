import { Button } from '@/shared/components/ui/Button';

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  busy = false,
}) {
  if (!open) return null;

  return (
    <div className="dialog-backdrop" role="presentation">
      <section
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmation-title"
      >
        <h2 id="confirmation-title">{title}</h2>
        {description ? <p>{description}</p> : null}
        <div className="dialog__actions">
          <Button variant="secondary" type="button" onClick={onCancel} disabled={busy}>
            {cancelText}
          </Button>
          <Button type="button" onClick={onConfirm} loading={busy}>
            {confirmText}
          </Button>
        </div>
      </section>
    </div>
  );
}
