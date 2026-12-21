import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  durations,
  motionTransition,
  PresenceSurface,
  useAppReducedMotion,
  variants,
} from '@/shared/components/animations';

const focusableSelector =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Drawer({ open, title, description, onClose, children, backdropClassName = '' }) {
  const titleId = useId();
  const drawerRef = useRef(null);
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const reduced = useAppReducedMotion();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      } else if (event.key === 'Tab') {
        const elements = [...drawerRef.current.querySelectorAll(focusableSelector)];
        const first = elements[0];
        const last = elements[elements.length - 1];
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
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <PresenceSurface
          className={`drawer-backdrop ${backdropClassName}`.trim()}
          variant="fade"
          duration={durations.overlay}
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.section
            ref={drawerRef}
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            variants={variants.drawer}
            transition={motionTransition(durations.overlay, reduced)}
          >
            <header className="drawer__header">
              <div>
                <h2 id={titleId}>{title}</h2>
                {description ? <p>{description}</p> : null}
              </div>
              <button
                ref={closeRef}
                type="button"
                className="drawer__close"
                aria-label="Close panel"
                onClick={onClose}
              >
                ×
              </button>
            </header>
            <div className="drawer__body">{children}</div>
          </motion.section>
        </PresenceSurface>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
