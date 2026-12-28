import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { PageHeader } from '@/shared/components/ui/PageHeader';

import { setupSteps } from '@/admin/feature/core-settings/data/coreSettingsData';

import { useOrganizationStructure } from '../hooks/useOrganizationStructure';

// ========================================
// Static Configuration
// ========================================

const routeByStep = Object.fromEntries(setupSteps.map((step) => [step.id, step.route]));

const completedSteps = setupSteps.filter((step) => step.status === 'done').length;

const earnedPoints = setupSteps.reduce(
  (total, step) => total + (step.status === 'done' ? step.points : 0),
  0,
);

const totalPoints = setupSteps.reduce((total, step) => total + step.points, 0);

// ========================================
// Setup Icons
// ========================================

const iconPaths = {
  'company-profile': (
    <>
      <rect x="5" y="3" width="14" height="18" rx="1" />
      <path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1m-4 6v-3h2v3" />
    </>
  ),

  entities: (
    <>
      <circle cx="12" cy="5" r="2" />
      <circle cx="5" cy="18" r="2" />
      <circle cx="19" cy="18" r="2" />
      <path d="M12 7v5M5 16v-4h14v4" />
    </>
  ),

  departments: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />
    </>
  ),

  cells: (
    <>
      <circle cx="9" cy="8" r="3" />
      <circle cx="17" cy="9" r="2" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2m1-6a4 4 0 0 1 5 4v2" />
    </>
  ),

  designations: (
    <>
      <rect x="4" y="7" width="16" height="13" rx="2" />
      <path d="M9 7V5a3 3 0 0 1 6 0v2" />
    </>
  ),

  'countries-states': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18M5 7h14M5 17h14" />
    </>
  ),

  locked: (
    <>
      <rect x="6" y="10" width="12" height="10" rx="2" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </>
  ),

  trophy: (
    <>
      <path d="M8 3h8v5a4 4 0 0 1-8 0V3ZM8 5H5v2a4 4 0 0 0 3 4m8-6h3v2a4 4 0 0 1-3 4M12 12v5m-4 3h8m-7-3h6" />
    </>
  ),

  upload: <path d="M12 16V4m-4 4 4-4 4 4M5 15v4h14v-4" />,

  download: <path d="M12 4v12m-4-4 4 4 4-4M5 17v3h14v-3" />,
};

// ========================================
// Setup Icon Component
// ========================================

function SetupIcon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  );
}

// ========================================
// Setup Overview Page
// ========================================

export default function SetupOverviewPage({ organizationName, organizationEncryptedId }) {
  // Organization Structure API
  const { organizationUnits, loading, error } = useOrganizationStructure(
    organizationEncryptedId ?? null,
  );

  const navigate = useNavigate();

  const [notice, setNotice] = useState('');

  // ========================================
  // Organization Counts
  // ========================================

  // Total Entities
  const entityCount = organizationUnits.reduce(
    (count, unit) => count + (unit.children?.length ?? 0),
    0,
  );

  // Total Sub Entities
  const subEntityCount = organizationUnits.reduce(
    (count, unit) =>
      count +
      (unit.children ?? []).reduce(
        (childCount, child) => childCount + (child.children?.length ?? 0),
        0,
      ),
    0,
  );

  // Total Cells
  const cellCount = organizationUnits.reduce(
    (count, unit) =>
      count +
      (unit.children ?? []).reduce(
        (childCount, child) =>
          childCount +
          (child.children ?? []).reduce(
            (nestedCount, nestedChild) => nestedCount + (nestedChild.children?.length ?? 0),
            0,
          ),
        0,
      ),
    0,
  );

  // ========================================
  // Step Details
  // ========================================

  const stepDetails = {
    'company-profile': {
      detail: 'Organization profile',
      action: 'Edit',
    },

    entities: {
      description:
        'Build entities, sub-entities and cells into one structure, each with its own ownership and details.',

      detail: `${entityCount} entities · ${subEntityCount} sub-entities · ${cellCount} cells`,

      action: 'Manage',
    },

    departments: {
      description:
        'Functional teams. Each department can hold sub-departments and a department head.',

      detail: '6 departments · 2 have no head yet',

      action: 'Continue',
    },

    designations: {
      detail: 'Not started',
      action: 'Set up',
    },

    'countries-states': {
      description: 'Country defaults and the states you operate in, with PT and LWF rules.',

      detail: 'India · 1 state',

      action: 'Review',
    },
  };

  // ========================================
  // Return JSX
  // ========================================

  return (
    <section className="core-page core-page--overview">
      {/* Page Header */}

      <PageHeader
        title={organizationName ? `Set up ${organizationName}` : 'Set up your organization'}
        description="Complete these steps once. They feed employee records, payroll and compliance across your workspace."
        actions={
          <Button size="small" onClick={() => navigate('/core-settings/first-login')}>
            ＋ Add organization
          </Button>
        }
      />

      <p className="core-muted">Preview only: setup progress is sample data.</p>

      {/* Setup Progress */}

      <section className="core-progress-card" aria-label="Setup progress">
        <div className="core-progress-ring">
          <strong>{Math.round((completedSteps / setupSteps.length) * 100)}%</strong>

          <span>setup score</span>
        </div>

        <div className="core-progress-card__body">
          <div className="core-progress-card__labels">
            <StatusChip variant="info">⚑ Level 3</StatusChip>

            <StatusChip variant="points">
              ⚡ {earnedPoints} / {totalPoints} pts
            </StatusChip>
          </div>

          <p className="core-progress-card__title">
            {completedSteps} of {setupSteps.length} steps done. Keep going.
          </p>

          <p className="core-muted">
            Next badge: <strong>Team mapper</strong> · Assign heads to 2 departments to earn it.
          </p>

          <Button size="small" onClick={() => navigate('/core-settings/departments')}>
            Continue step 3 ›
          </Button>
        </div>

        <div className="core-badge-row" aria-label="Setup badges">
          {setupSteps.map((step) => (
            <div
              className={`core-badge core-badge--${step.status} core-badge--${step.id}`}
              key={step.id}
            >
              <span className="core-badge__icon">
                <SetupIcon name={step.status === 'locked' ? 'locked' : step.id} />
              </span>

              <strong>{step.badge}</strong>

              <small>
                {step.status === 'done'
                  ? 'Earned'
                  : step.status === 'in-progress'
                    ? 'In progress'
                    : 'Locked'}
              </small>
            </div>
          ))}
        </div>
      </section>

      {/* Main Overview Grid */}

      <div className="core-overview-grid">
        {/* Setup Steps Panel */}

        <section className="core-panel core-steps-panel">
          <header className="core-panel__header">
            <div>
              <h2>Setup steps</h2>

              <p>Do them in order. You can come back and edit any step later.</p>
            </div>
          </header>

          <div className="core-step-list">
            {setupSteps.map((step) => (
              <article className="core-step" id={step.id} key={step.id}>
                <span className={`core-step__number core-step__number--${step.id}`}>
                  <SetupIcon name={step.id} />

                  {step.status === 'done' ? (
                    <span className="core-step__check" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="m5 13 4 4L19 7"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  ) : null}
                </span>

                <div className="core-step__content">
                  <div className="core-step__heading">
                    <span>STEP {step.number} ·</span>

                    <strong>{step.title}</strong>

                    <StatusChip
                      variant={
                        step.status === 'done'
                          ? 'success'
                          : step.status === 'in-progress'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {step.status === 'done'
                        ? 'Done'
                        : step.status === 'in-progress'
                          ? 'In progress'
                          : 'Not started'}
                    </StatusChip>s

                    <span
                      className={`core-step__points ${
                        step.status === 'done' ? 'core-step__points--earned' : ''
                      }`}
                    >
                      <SetupIcon name="trophy" />+{step.points} pts
                      {step.status === 'done' ? ' earned' : ''}
                    </span>
                  </div>

                  <p>{stepDetails[step.id]?.description || step.description}</p>

                  <small>{stepDetails[step.id]?.detail}</small>
                </div>

                <Button
                  variant={step.status === 'in-progress' ? 'primary' : 'secondary'}
                  size="small"
                  onClick={() =>
                    navigate(
                      step.id === 'company-profile'
                        ? `${routeByStep[step.id]}?edit=1`
                        : routeByStep[step.id],
                    )
                  }
                >
                  {stepDetails[step.id]?.action}
                </Button>
              </article>
            ))}
          </div>
        </section>

        {/* Right Side Panel */}

        <aside className="core-overview-aside">
          {/* Organization Structure */}

          <section className="core-panel core-structure-panel">
            <header className="core-panel__header">
              <div>
                <h2>Organization structure</h2>

                <p>Preview of your organization setup</p>
              </div>

              <Link to="/core-settings/entities">Open</Link>
            </header>

            <div className="core-structure-tree">
              {/* Loading */}

              {loading ? (
                <p className="core-muted">Loading organization structure...</p>
              ) : error ? (
                /* Error */

                <p className="core-inline-notice">{error}</p>
              ) : organizationUnits.length === 0 ? (
                /* Empty Data */

                <p className="core-muted">No organization structure found.</p>
              ) : (
                /* Organization List */

                organizationUnits.map((unit) => (
                  <div key={unit.id}>
                    {/* Organization */}

                    <div className="core-structure-tree__row core-structure-tree__root">
                      <span className="core-structure-tree__icon">
                        <SetupIcon name="company-profile" />
                      </span>

                      <strong>{unit.name}</strong>

                      <small>{unit.kind}</small>
                    </div>

                    {/* Entity List */}

                    {(unit.children ?? []).map((child) => (
                      <div key={child.id}>
                        <div className="core-structure-tree__row core-structure-tree__entity">
                          <span className="core-structure-tree__icon">
                            <SetupIcon name="entities" />
                          </span>

                          <strong>{child.name}</strong>

                          <small>{child.kind}</small>
                        </div>

                        {/* Sub Entity List */}

                        {(child.children ?? []).map((nestedChild) => (
                          <div key={nestedChild.id}>
                            <div className="core-structure-tree__row core-structure-tree__child">
                              <span className="core-structure-tree__icon">
                                <SetupIcon name="entities" />
                              </span>

                              <strong>{nestedChild.name}</strong>

                              <small>{nestedChild.kind}</small>
                            </div>

                            {/* Cell List */}

                            {(nestedChild.children ?? []).map((cell) => (
                              <div
                                className="core-structure-tree__row core-structure-tree__cell"
                                key={cell.id}
                              >
                                <span className="core-structure-tree__icon">
                                  <SetupIcon name="cells" />
                                </span>

                                <strong>{cell.name}</strong>

                                <small>{cell.kind}</small>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* AI Import Panel */}

          <section className="core-panel core-import-panel">
            <span className="core-import-panel__label">✦ AI assist</span>

            <h2>Import your structure from a spreadsheet</h2>

            <p>
              Upload your existing list of departments, sub-departments and designations. AI assist
              matches the columns, flags duplicates and shows you a preview before anything is
              saved.
            </p>

            <div className="core-import-panel__actions">
              <Button
                size="small"
                variant="secondary"
                icon={<SetupIcon name="upload" />}
                onClick={() => setNotice('Spreadsheet import is not available in this preview.')}
              >
                Upload Excel or CSV
              </Button>

              <Button
                size="small"
                variant="text"
                icon={<SetupIcon name="download" />}
                onClick={() =>
                  setNotice('The spreadsheet template is not available in this preview.')
                }
              >
                Template
              </Button>
            </div>
          </section>

          {/* Notification */}

          {notice ? (
            <p className="core-inline-notice" role="status">
              {notice}
            </p>
          ) : null}
        </aside>
      </div>
    </section>
  );
}
