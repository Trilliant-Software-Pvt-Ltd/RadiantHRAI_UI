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
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  busy = false,
}) {
  const reduced = useAppReducedMotion();

  return (
    <AnimatePresence>
      {open ? (
        <PresenceSurface
          className="dialog-backdrop"
          role="presentation"
          duration={durations.overlay}
        >
          <motion.section
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            variants={variants.modal}
            transition={motionTransition(durations.overlay, reduced)}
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
          </motion.section>
        </PresenceSurface>
      ) : null}
    </AnimatePresence>
  );
}
