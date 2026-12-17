import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { colorThemes, useThemeStore } from '@/core/theme/themeStore';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { Select } from '@/shared/components/forms/Select';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { AICopilotButton } from '@/shared/components/ui/AICopilotButton';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { Tabs } from '@/shared/components/ui/Tabs';
import './appearance-page.css';

const modes = [
  { value: 'light', label: 'Light', description: 'Bright surfaces with the navy frame.' },
  { value: 'dark', label: 'Dark', description: 'Easier on the eyes in low light.' },
  {
    value: 'system',
    label: 'Match system',
    description: 'Follows your device and switches by itself.',
  },
];

const themes = {
  navy: { color: '#2a52be', description: 'Calm and corporate.' },
  'bright-blue': { color: '#1a62f2', description: 'Fresh and energetic.' },
  teal: { color: '#0f8783', description: 'Modern and balanced.' },
  emerald: { color: '#15803d', description: 'Growth and wellbeing.' },
  indigo: { color: '#4f46e5', description: 'Focused and contemporary.' },
  violet: { color: '#7c3aed', description: 'Creative and expressive.' },
  rose: { color: '#be185d', description: 'Warm and friendly.' },
  sunset: { color: '#c2410c', description: 'Bold and optimistic.' },
};

function ThemePreview({ mode, color }) {
  return (
    <div
      className={`appearance-mini appearance-mini--${mode}`}
      style={{ '--preview-color': color }}
      aria-hidden="true"
    >
      <div className="appearance-mini__header">
        <span />
        <span />
      </div>
      <div className="appearance-mini__body">
        <div className="appearance-mini__rail">
          <span />
          <span />
          <span />
        </div>
        <div className="appearance-mini__content">
          <span className="appearance-mini__title" />
          <span className="appearance-mini__line" />
          <div className="appearance-mini__panel">
            <span />
            <span />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AppearancePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const preference = useThemeStore((state) => state.preference);
  const mode = useThemeStore((state) => state.mode);
  const colorTheme = useThemeStore((state) => state.colorTheme);
  const increaseContrast = useThemeStore((state) => state.increaseContrast);
  const reduceMotion = useThemeStore((state) => state.reduceMotion);
  const setMode = useThemeStore((state) => state.setMode);
  const setColorTheme = useThemeStore((state) => state.setColorTheme);
  const setIncreaseContrast = useThemeStore((state) => state.setIncreaseContrast);
  const setReduceMotion = useThemeStore((state) => state.setReduceMotion);
  const [previewTab, setPreviewTab] = useState('company');
  const [previewCodes, setPreviewCodes] = useState(true);
  const [previewRegistered, setPreviewRegistered] = useState(true);
  const [notice, setNotice] = useState('');
  const returnTo = location.state?.returnTo;

  const showPreviewNotice = () => setNotice('Preview only: no changes were saved.');

  return (
    <div className="appearance-page">
      <header className="appearance-header">
        <div>
          <button
            type="button"
            className="appearance-back"
            aria-label="Back to previous page"
            onClick={() =>
              navigate(
                typeof returnTo === 'string' && returnTo.startsWith('/core-settings')
                  ? returnTo
                  : '/core-settings/setup',
              )
            }
          >
            ← Back
          </button>
          <span className="appearance-breadcrumb"> · My settings · Appearance</span>
          <h1>Appearance</h1>
          <p>Choose how your workspace looks. Preferences are saved on this device.</p>
        </div>
        <div className="appearance-header__actions">
          <span className="appearance-saved">✓ Saved on this device</span>
          <Button variant="secondary" size="small" disabled>
            Reset to organization default
          </Button>
        </div>
      </header>

      <section className="appearance-section" aria-labelledby="appearance-mode">
        <h2 id="appearance-mode">Mode</h2>
        <p>Light or dark surfaces. The navy top bar and sidebar stay the same.</p>
        <div className="appearance-mode-grid" role="radiogroup" aria-label="Mode">
          {modes.map((item) => (
            <label
              key={item.value}
              className={`appearance-choice${preference === item.value ? ' is-selected' : ''}`}
            >
              <ThemePreview
                mode={item.value === 'system' ? mode : item.value}
                color={themes[colorTheme].color}
              />
              <span className="appearance-choice__title">
                <input
                  type="radio"
                  name="appearance-mode"
                  checked={preference === item.value}
                  onChange={() => setMode(item.value)}
                />
                <strong>{item.label}</strong>
              </span>
              <span className="appearance-choice__description">{item.description}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="appearance-section" aria-labelledby="appearance-colors">
        <div className="appearance-section__heading">
          <div>
            <h2 id="appearance-colors">Color theme</h2>
            <p>
              Changes buttons, links, tabs, toggles and selected states. Green, amber and red still
              mean done, in progress and error in every theme.
            </p>
          </div>
          <span className="appearance-count">{colorThemes.length} themes</span>
        </div>
        <div className="appearance-color-grid" role="radiogroup" aria-label="Color theme">
          {colorThemes.map((theme) => (
            <label
              key={theme.value}
              className={`appearance-choice${colorTheme === theme.value ? ' is-selected' : ''}`}
            >
              <ThemePreview mode={mode} color={themes[theme.value].color} />
              <span className="appearance-choice__title">
                <input
                  className="appearance-color-radio"
                  type="radio"
                  name="appearance-color"
                  checked={colorTheme === theme.value}
                  onChange={() => setColorTheme(theme.value)}
                  style={{ '--swatch': themes[theme.value].color }}
                />
                <strong>{theme.label}</strong>
                {colorTheme === theme.value ? (
                  <span className="appearance-choice__check" aria-hidden="true">
                    ✓
                  </span>
                ) : null}
              </span>
              <span className="appearance-choice__description">
                {themes[theme.value].description}
              </span>
            </label>
          ))}
        </div>
      </section>

      <div className="appearance-columns">
        <section className="appearance-section" aria-labelledby="appearance-preview">
          <h2 id="appearance-preview">Live preview</h2>
          <p>How common controls look with your choice.</p>
          <Tabs
            label="Preview sections"
            value={previewTab}
            onChange={setPreviewTab}
            tabs={[
              { id: 'company', label: 'Company profile' },
              { id: 'entities', label: 'Entities' },
              { id: 'departments', label: 'Departments' },
            ]}
          />
          <div className="appearance-preview__row">
            <Button size="small" onClick={showPreviewNotice}>
              Save and continue
            </Button>
            <Button variant="secondary" size="small" onClick={showPreviewNotice}>
              Add entity
            </Button>
            <Button variant="text" size="small" onClick={showPreviewNotice}>
              Skip for now
            </Button>
          </div>
          <div className="appearance-preview__row">
            <ToggleSwitch
              label="Auto-generate codes"
              checked={previewCodes}
              onChange={(event) => setPreviewCodes(event.target.checked)}
            />
            <Checkbox
              label="Same as registered"
              checked={previewRegistered}
              onChange={(event) => setPreviewRegistered(event.target.checked)}
            />
            <Button variant="text" size="small" onClick={showPreviewNotice}>
              View audit log
            </Button>
          </div>
          <div className="appearance-preview__row">
            <StatusChip variant="info">Selected</StatusChip>
            <StatusChip variant="success">✓ Done</StatusChip>
            <StatusChip variant="warning">In progress</StatusChip>
            <StatusChip variant="ai">✦ AI suggestion</StatusChip>
          </div>
          <div className="appearance-progress">
            <span>Setup progress</span>
            <strong>4 of 6</strong>
            <progress value="4" max="6" aria-label="Sample setup progress" />
          </div>
        </section>

        <section className="appearance-section" aria-labelledby="appearance-accessibility">
          <h2 id="appearance-accessibility">Accessibility</h2>
          <p>Works with any theme.</p>
          <div className="appearance-options">
            <div>
              <ToggleSwitch
                label="Increase contrast"
                checked={increaseContrast}
                onChange={(event) => setIncreaseContrast(event.target.checked)}
              />
              <p>Darker text and stronger borders.</p>
            </div>
            <div>
              <ToggleSwitch
                label="Reduce motion"
                checked={reduceMotion}
                onChange={(event) => setReduceMotion(event.target.checked)}
              />
              <p>Turns off confetti and badge animations.</p>
            </div>
          </div>
        </section>
      </div>

      <section className="appearance-section" aria-labelledby="appearance-organization">
        <div className="appearance-section__heading">
          <div>
            <h2 id="appearance-organization">Organization default</h2>
            <p>Organization-wide settings are not available in this preview.</p>
          </div>
          <span className="appearance-count">Preview</span>
        </div>
        <div className="appearance-organization-grid">
          <Select label="Default theme for new users" placeholder="Unavailable" disabled />
          <Select label="Default mode" placeholder="Unavailable" disabled />
          <ToggleSwitch label="Let employees choose their own theme" disabled />
          <ToggleSwitch label="Allow dark mode" disabled />
        </div>
      </section>
      <AICopilotButton className="appearance-copilot" onClick={showPreviewNotice} />
      {notice ? (
        <p className="appearance-notice" role="status">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
