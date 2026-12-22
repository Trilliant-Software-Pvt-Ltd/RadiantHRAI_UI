import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { PageHeader } from '@/shared/components/ui/PageHeader';

const completedSteps = [
  [
    'Organization profile',
    'Northwind Logistics · Sample organization',
    '/core-settings/company-profile',
  ],
  [
    'Entities, sub-entities and cells',
    '4 entities · 6 sub-entities · 2 cells',
    '/core-settings/entities',
  ],
  [
    'Departments and sub-departments',
    '6 departments · 9 sub-departments',
    '/core-settings/departments',
  ],
  ['Designations and grades', '18 designations · 4 grades', '/core-settings/designations'],
  ['Countries and states', 'India · 4 states', '/core-settings/countries-states'],
];

export default function SetupCompletePage() {
  const navigate = useNavigate();
  const [notice, setNotice] = useState('');

  return (
    <section className="core-page">
      <PageHeader title="Core settings / Setup overview" />
      <section className="core-complete-card">
        <div className="core-complete-card__hero">
          <span className="core-complete-card__trophy" aria-hidden="true">
            ✓
          </span>
          <div>
            <StatusChip variant="success">Setup complete · 500 / 500 pts</StatusChip>
            <h1>Northwind Logistics is set up</h1>
            <p>
              All 5 steps are complete. Your structure is ready for employees, attendance, leave and
              payroll.
            </p>
            <small>Setup completion preview</small>
          </div>
          <Button
            variant="secondary"
            onClick={() => setNotice('PDF export is not connected in this preview.')}
          >
            Download summary (PDF)
          </Button>
          <Button
            onClick={() =>
              setNotice('Employee onboarding is outside the Core Settings screens in this preview.')
            }
          >
            Add employees
          </Button>
        </div>

        <div className="core-complete-badges">
          {[
            'Identity set',
            'Structure builder',
            'Team mapper',
            'Career architect',
            'Compliance ready',
          ].map((badge, index) => (
            <span className={`core-complete-badge core-complete-badge--${index}`} key={badge}>
              <i aria-hidden="true">{index + 1}</i>
              {badge}
            </span>
          ))}
        </div>

        <div className="core-complete-grid">
          <section className="core-panel">
            <header className="core-panel__header">
              <div>
                <h2>Setup steps</h2>
                <p>All done. Edit any step at any time.</p>
              </div>
            </header>
            {completedSteps.map(([title, detail, route], index) => (
              <button
                className="core-complete-row"
                key={title}
                type="button"
                onClick={() => navigate(route)}
              >
                <span className="core-complete-row__check" aria-hidden="true">
                  ✓
                </span>
                <span>
                  <strong>
                    {index + 1}. {title}
                  </strong>
                  <small>{detail}</small>
                </span>
                <span className="core-complete-row__edit">Edit</span>
              </button>
            ))}
          </section>
          <aside className="core-panel">
            <header className="core-panel__header">
              <div>
                <h2>What to do next</h2>
                <p>These modules use the structure you just built.</p>
              </div>
            </header>
            <p className="core-recommended">
              Recommended next · Invite your team or import them from Excel.
            </p>
            <div className="core-next-list">
              <article className="core-next-item">
                <span className="core-next-item__icon core-next-item__icon--blue">+</span>
                <div>
                  <strong>Start onboarding</strong>
                  <p>Each employee is linked to an entity, department and designation.</p>
                </div>
                <Button size="small" onClick={() => navigate('/core-settings/first-login')}>
                  Start
                </Button>
              </article>
              <article className="core-next-item">
                <span className="core-next-item__icon core-next-item__icon--teal">◷</span>
                <div>
                  <strong>Set up attendance and shifts</strong>
                  <p>Working hours and attendance rules for each entity.</p>
                </div>
              </article>
              <article className="core-next-item">
                <span className="core-next-item__icon core-next-item__icon--violet">✓</span>
                <div>
                  <strong>Create leave policies</strong>
                  <p>Leave types, quotas and holiday calendars.</p>
                </div>
              </article>
              <article className="core-next-item">
                <span className="core-next-item__icon core-next-item__icon--orange">₹</span>
                <div>
                  <strong>Configure payroll</strong>
                  <p>Salary structures and state payroll rules.</p>
                </div>
              </article>
            </div>
          </aside>
        </div>
        {notice ? (
          <p className="core-inline-notice" role="status">
            {notice}
          </p>
        ) : null}
      </section>
    </section>
  );
}
