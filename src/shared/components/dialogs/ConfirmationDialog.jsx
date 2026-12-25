import { useEffect, useId, useRef } from 'react';
import { Button } from '@/shared/components/ui/Button';
import { AnimatePresence, motion } from 'framer-motion';
import {
  durations,
  motionTransition,
  PresenceSurface,
  useAppReducedMotion,
  variants,
} from '@/shared/components/animations';

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmText = 'Confirm',
  confirmVariant = 'primary',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  busy = false,
}) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  const busyRef = useRef(busy);
  const reduced = useAppReducedMotion();

  useEffect(() => {
    onCancelRef.current = onCancel;
    busyRef.current = busy;
  }, [onCancel, busy]);

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    dialogRef.current?.querySelector('button:not([disabled])')?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !busyRef.current) {
        event.preventDefault();
        onCancelRef.current();
      } else if (event.key === 'Tab') {
        const buttons = [...dialogRef.current.querySelectorAll('button:not([disabled])')];
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open ? (
        <PresenceSurface
          className="dialog-backdrop"
          role="presentation"
          duration={durations.overlay}
        >
          <motion.section
            ref={dialogRef}
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            variants={variants.modal}
            transition={motionTransition(durations.overlay, reduced)}
          >
            <h2 id={titleId}>{title}</h2>
            {description ? <p>{description}</p> : null}
            <div className="dialog__actions">
              <Button variant="secondary" type="button" onClick={onCancel} disabled={busy}>
                {cancelText}
              </Button>
              <Button variant={confirmVariant} type="button" onClick={onConfirm} loading={busy}>
                {confirmText}
              </Button>
            </div>
          </motion.section>
        </PresenceSurface>
      ) : null}
    </AnimatePresence>
  );
}
