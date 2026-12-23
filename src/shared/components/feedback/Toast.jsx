import { useCallback, useEffect, useMemo, useState } from 'react';
import { ToastContext } from '@/shared/components/feedback/ToastContext';
import './toast.css';

const TOAST_TYPES = new Set(['success', 'error', 'warning', 'information', 'loading', 'ai']);
const AUTO_CLOSE_TYPES = new Set(['success', 'information']);
const MAX_VISIBLE_TOASTS = 3;
let nextToastId = 0;

function validateToastOptions(options) {
  if (!options || typeof options !== 'object') {
    throw new TypeError('Toast options must be an object.');
  }
  if (!TOAST_TYPES.has(options.type)) {
    throw new TypeError(`Unsupported toast type: ${options.type}.`);
  }
  if (typeof options.title !== 'string' || !options.title.trim()) {
    throw new TypeError('Toast title is required.');
  }
  if (options.title.length > 40) {
    throw new RangeError('Toast titles must be 40 characters or fewer.');
  }
  if (options.description != null && typeof options.description !== 'string') {
    throw new TypeError('Toast description must be a string.');
  }
  if (options.description?.length > 90) {
    throw new RangeError('Toast descriptions must be 90 characters or fewer.');
  }
  if (
    options.action != null &&
    (typeof options.action.label !== 'string' ||
      !options.action.label.trim() ||
      typeof options.action.onClick !== 'function')
  ) {
    throw new TypeError('Toast action requires a label and an onClick function.');
  }

  const action = options.action
    ? { label: options.action.label.trim(), onClick: options.action.onClick }
    : null;
  const duration = AUTO_CLOSE_TYPES.has(options.type) ? (action ? 8000 : 5000) : null;

  return {
    type: options.type,
    title: options.title.trim(),
    description: options.description?.trim() || '',
    action,
    dismissible: options.dismissible !== false,
    duration,
  };
}

function ToastIcon({ type }) {
  const icons = {
    success: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </>
    ),
    error: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m9 9 6 6m0-6-6 6" />
      </>
    ),
    warning: (
      <>
        <path d="M10.3 3.9 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4m0 3h.01" />
      </>
    ),
    information: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5m0-8h.01" />
      </>
    ),
    loading: <circle className="toast__spinner" cx="12" cy="12" r="9" />,
    ai: (
      <>
        <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
        <path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14ZM5 3l.7 1.3L7 5l-1.3.7L5 7l-.7-1.3L3 5l1.3-.7L5 3Z" />
      </>
    ),
  };

  return (
    <svg
      className={`toast__icon toast__icon--${type}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[type]}
    </svg>
  );
}

function Toast({ toast, onDismiss }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [timerRun, setTimerRun] = useState(0);
  const paused = hovered || focused;
  const dismiss = useCallback(() => onDismiss(toast.id), [onDismiss, toast.id]);

  useEffect(() => {
    if (toast.duration == null || paused) return undefined;
    const timerId = window.setTimeout(dismiss, toast.duration);
    return () => window.clearTimeout(timerId);
  }, [dismiss, paused, toast.duration]);

  const handleMouseLeave = () => {
    setHovered(false);
    setTimerRun((run) => run + 1);
  };

  const handleBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setFocused(false);
      setTimerRun((run) => run + 1);
    }
  };

  const handleAction = () => {
    toast.action.onClick();
    dismiss();
  };

  return (
    <article
      className={`toast toast--${toast.type}${paused ? ' is-paused' : ''}`}
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={handleMouseLeave}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={handleBlur}
    >
      <span className="toast__accent" aria-hidden="true" />
      <ToastIcon type={toast.type} />
      <div className="toast__content">
        <strong className="toast__title">{toast.title}</strong>
        {toast.description ? <p className="toast__description">{toast.description}</p> : null}
        {toast.action ? (
          <button className="toast__action" type="button" onClick={handleAction}>
            {toast.action.label}
          </button>
        ) : null}
      </div>
      {toast.dismissible ? (
        <button
          className="toast__close"
          type="button"
          aria-label={`Dismiss notification: ${toast.title}`}
          onClick={dismiss}
        >
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      ) : null}
      {toast.action && toast.duration != null ? (
        <span className="toast__timer" aria-hidden="true">
          <span
            key={timerRun}
            style={{
              animationDuration: `${toast.duration}ms`,
              animationPlayState: paused ? 'paused' : 'running',
            }}
          />
        </span>
      ) : null}
    </article>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((options) => {
    const toast = validateToastOptions(options);
    const id = `toast-${++nextToastId}`;

    setToasts((current) => {
      const next = [{ ...toast, id }, ...current];
      if (next.length <= MAX_VISIBLE_TOASTS) return next;

      let oldestDismissibleIndex = -1;
      for (let index = next.length - 1; index >= 0; index -= 1) {
        if (next[index].dismissible) {
          oldestDismissibleIndex = index;
          break;
        }
      }
      next.splice(oldestDismissibleIndex >= 0 ? oldestDismissibleIndex : next.length - 1, 1);
      return next;
    });

    return id;
  }, []);

  const updateToast = useCallback((id, options) => {
    setToasts((current) =>
      current.map((toast) =>
        toast.id === id ? { ...validateToastOptions({ ...toast, ...options }), id } : toast,
      ),
    );
  }, []);

  const value = useMemo(
    () => ({ showToast, updateToast, dismissToast }),
    [dismissToast, showToast, updateToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" aria-label="Notifications">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
