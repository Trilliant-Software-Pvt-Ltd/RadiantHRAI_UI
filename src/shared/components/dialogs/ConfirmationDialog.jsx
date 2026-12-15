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
          <button
            className="button button--secondary"
            type="button"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelText}
          </button>
          <button className="button" type="button" onClick={onConfirm} disabled={busy}>
            {busy ? 'Please wait...' : confirmText}
          </button>
        </div>
      </section>
    </div>
  );
}
