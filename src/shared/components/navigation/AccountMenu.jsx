import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { durations, PresenceSurface } from '@/shared/components/animations';
import './account-menu.css';

const icons = {
  profile: (
    <>
      <circle cx="9" cy="7" r="3" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2m1-14a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v1" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4m0 3h.01" />
    </>
  ),
  signout: <path d="M5 5l14 14M19 5 5 19" />,
};

function MenuIcon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

export function AccountMenu({
  name,
  organization,
  preference,
  colorTheme,
  colorThemes,
  onModeChange,
  onColorChange,
  onSignOut,
  onOpen,
  onAppearanceSettings,
}) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const rootRef = useRef(null);
  const panelRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();
  const displayName = name?.trim() || 'Account';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  useEffect(() => {
    if (!open) return undefined;
    panelRef.current?.querySelector('button')?.focus();
    const handlePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const unavailable = (feature) => setNotice(`${feature} is not available in this preview.`);

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        ref={triggerRef}
        className="account-menu__avatar"
        type="button"
        aria-label="Account menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          if (!open) onOpen?.();
          setNotice('');
          setOpen(!open);
        }}
      >
        {initials}
      </button>
      <AnimatePresence>
        {open ? (
          <PresenceSurface
            as="section"
            variant="menu"
            duration={durations.overlay}
            ref={panelRef}
            id={menuId}
            className="account-menu__panel"
            role="dialog"
            aria-label="Account options"
          >
            <div className="account-menu__identity">
              <span className="account-menu__avatar account-menu__avatar--large" aria-hidden="true">
                {initials}
              </span>
              <div>
                <strong>{displayName}</strong>
                <span>{organization ? `${organization} · ` : ''}Preview</span>
              </div>
            </div>
            <div className="account-menu__group">
              <button
                type="button"
                className="account-menu__item"
                onClick={() => unavailable('My profile')}
              >
                <MenuIcon name="profile" /> My profile
              </button>
              <button
                type="button"
                className="account-menu__item"
                onClick={() => unavailable('My settings')}
              >
                <MenuIcon name="settings" /> My settings
              </button>
            </div>
            <div className="account-menu__appearance">
              <strong>Appearance</strong>
              <div className="account-menu__modes" role="group" aria-label="Appearance mode">
                {['light', 'dark', 'system'].map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    aria-pressed={preference === mode}
                    onClick={() => onModeChange(mode)}
                  >
                    {mode[0].toUpperCase() + mode.slice(1)}
                  </button>
                ))}
              </div>
              <div className="account-menu__colors" role="group" aria-label="Color theme">
                {colorThemes.map((theme) => (
                  <button
                    type="button"
                    key={theme.value}
                    className={`account-menu__color account-menu__color--${theme.value}`}
                    aria-label={`${theme.label} color theme`}
                    aria-pressed={colorTheme === theme.value}
                    onClick={() => onColorChange(theme.value)}
                  >
                    {colorTheme === theme.value ? '✓' : ''}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="account-menu__more"
                onClick={() => {
                  setOpen(false);
                  onAppearanceSettings();
                }}
              >
                More appearance settings ›
              </button>
            </div>
            <div className="account-menu__group">
              <button
                type="button"
                className="account-menu__item"
                onClick={() => unavailable('Help and support')}
              >
                <MenuIcon name="help" /> Help and support
              </button>
              <button
                type="button"
                className="account-menu__item"
                onClick={() => {
                  setOpen(false);
                  onSignOut();
                }}
                title="End this browser session"
              >
                <MenuIcon name="signout" /> Sign out
              </button>
            </div>
            {notice ? (
              <p className="account-menu__notice" role="status">
                {notice}
              </p>
            ) : null}
          </PresenceSurface>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
