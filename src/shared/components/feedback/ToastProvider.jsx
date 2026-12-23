import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import checkCircle from '@iconify-icons/lucide/circle-check';
import errorCircle from '@iconify-icons/lucide/circle-x';
import warningTriangle from '@iconify-icons/lucide/triangle-alert';
import infoCircle from '@iconify-icons/lucide/info';
import loader from '@iconify-icons/lucide/loader-circle';
import sparkles from '@iconify-icons/lucide/sparkles';
import closeIcon from '@iconify-icons/lucide/x';
import { ToastContext } from '@/shared/components/feedback/ToastContext';
import './toast.css';

const icons = {
  success: checkCircle,
  error: errorCircle,
  warning: warningTriangle,
  information: infoCircle,
  loading: loader,
  ai: sparkles,
};

function validateToast(toast, partial = false) {
  if ((!partial || 'type' in toast) && !Object.hasOwn(icons, toast.type)) {
    throw new Error('A valid toast type is required.');
  }
  if ((!partial || 'title' in toast) && (typeof toast.title !== 'string' || !toast.title.trim())) {
    throw new Error('A valid toast title is required.');
  }
  if (
    toast.action &&
    (typeof toast.action.label !== 'string' ||
      !toast.action.label.trim() ||
      typeof toast.action.onClick !== 'function')
  ) {
    throw new Error('A toast action requires a label and onClick callback.');
  }
}

function Toast({ toast, dismiss }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const duration =
    toast.type === 'success' || toast.type === 'information' ? (toast.action ? 8000 : 5000) : 0;

  useEffect(() => {
    if (!duration || paused) return undefined;
    const timer = window.setTimeout(() => dismiss(toast.id), duration);
    return () => window.clearTimeout(timer);
  }, [dismiss, duration, paused, toast.id, toast.revision]);

  return (
    <article
      className={`toast toast--${toast.type}`}
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-atomic="true"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <Icon className="toast__icon" icon={icons[toast.type]} aria-hidden="true" />
      <div className="toast__content">
        <strong>{toast.title}</strong>
        {toast.description ? <p>{toast.description}</p> : null}
        {toast.action ? (
          <button
            type="button"
            className="toast__action"
            onClick={() => {
              toast.action.onClick();
              dismiss(toast.id);
            }}
          >
            {toast.action.label}
          </button>
        ) : null}
      </div>
      {toast.type !== 'loading' ? (
        <button
          type="button"
          className="toast__close"
          aria-label={`Dismiss ${toast.title}`}
          onClick={() => dismiss(toast.id)}
        >
          <Icon icon={closeIcon} aria-hidden="true" />
        </button>
      ) : null}
      {duration && toast.action && !paused ? (
        <span key={toast.revision} className="toast__timer" aria-hidden="true" />
      ) : null}
    </article>
  );
}

export function ToastProvider({ children }) {
  const [notifications, setNotifications] = useState({ visible: [], queued: [] });
  const nextId = useRef(0);

  const showToast = useCallback((toast) => {
    validateToast(toast);
    const notification = { ...toast, id: ++nextId.current, revision: 0 };
    setNotifications(({ visible, queued }) => {
      if (visible.length < 3) return { visible: [notification, ...visible], queued };
      const replaceIndex = visible.findLastIndex(
        (item) => item.type === 'success' || item.type === 'information',
      );
      if (replaceIndex < 0) return { visible, queued: [...queued, notification] };
      return {
        visible: [notification, ...visible.filter((_, index) => index !== replaceIndex)],
        queued,
      };
    });
    return notification.id;
  }, []);

  const dismissToast = useCallback((id) => {
    setNotifications(({ visible, queued }) => {
      if (!visible.some((toast) => toast.id === id)) {
        return { visible, queued: queued.filter((toast) => toast.id !== id) };
      }
      const remaining = visible.filter((toast) => toast.id !== id);
      return queued.length
        ? { visible: [queued[0], ...remaining], queued: queued.slice(1) }
        : { visible: remaining, queued };
    });
  }, []);

  const updateToast = useCallback((id, changes) => {
    validateToast(changes, true);
    setNotifications(({ visible, queued }) => {
      const update = (toast) =>
        toast.id === id ? { ...toast, ...changes, id, revision: toast.revision + 1 } : toast;
      return { visible: visible.map(update), queued: queued.map(update) };
    });
  }, []);

  const value = useMemo(
    () => ({ showToast, dismissToast, updateToast }),
    [showToast, dismissToast, updateToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" aria-label="Notifications">
        {notifications.visible.map((toast) => (
          <Toast key={`${toast.id}-${toast.type}`} toast={toast} dismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
