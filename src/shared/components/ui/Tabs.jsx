import { useId } from 'react';
import { motion } from 'framer-motion';
import { durations, motionTransition, useAppReducedMotion } from '@/shared/components/animations';

export function Tabs({ tabs = [], value, onChange, label = 'Sections', className = '' }) {
  const generatedId = useId();
  const reduced = useAppReducedMotion();
  const activeTab = value ?? tabs.find((tab) => !tab.disabled)?.id;

  return (
    <div
      className={`section-tabs ${className}`.trim()}
      role="tablist"
      aria-label={label}
      aria-orientation="horizontal"
    >
      {tabs.map((tab) => {
        const selected = tab.id === activeTab;

        return (
          <button
            key={tab.id}
            id={`${generatedId}-${tab.id}`}
            className={`section-tabs__tab${selected ? ' is-active' : ''}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={tab.panelId}
            disabled={tab.disabled || tab.status === 'locked'}
            onClick={() => onChange?.(tab.id)}
            onKeyDown={(event) => {
              const enabledTabs = Array.from(
                event.currentTarget.parentElement.querySelectorAll('[role="tab"]:not(:disabled)'),
              );
              const currentIndex = enabledTabs.indexOf(event.currentTarget);
              let nextIndex;

              if (event.key === 'ArrowRight') {
                nextIndex = (currentIndex + 1) % enabledTabs.length;
              } else if (event.key === 'ArrowLeft') {
                nextIndex = (currentIndex - 1 + enabledTabs.length) % enabledTabs.length;
              } else if (event.key === 'Home') {
                nextIndex = 0;
              } else if (event.key === 'End') {
                nextIndex = enabledTabs.length - 1;
              }

              if (nextIndex !== undefined) {
                event.preventDefault();
                enabledTabs[nextIndex]?.focus();
              }
            }}
          >
            <span>{tab.label}</span>
            {selected ? (
              <motion.span
                className="section-tabs__indicator"
                layoutId={`${generatedId}-indicator`}
                transition={motionTransition(durations.content, reduced)}
                aria-hidden="true"
              />
            ) : null}
            {tab.status === 'done' ? (
              <span className="section-tabs__done" aria-label="Complete" />
            ) : null}
            {tab.status === 'in-progress' ? (
              <span className="section-tabs__progress" aria-label="In progress" />
            ) : null}
            {tab.status === 'locked' ? (
              <span className="section-tabs__locked" aria-label="Locked" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
