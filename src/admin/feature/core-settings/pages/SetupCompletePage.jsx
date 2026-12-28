import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import badgeCheck from '@iconify-icons/lucide/badge-check';
import briefcaseBusiness from '@iconify-icons/lucide/briefcase-business';
import calendarClock from '@iconify-icons/lucide/calendar-clock';
import calendarHeart from '@iconify-icons/lucide/calendar-heart';
import check from '@iconify-icons/lucide/check';
import chevronRight from '@iconify-icons/lucide/chevron-right';
import creditCard from '@iconify-icons/lucide/credit-card';
import download from '@iconify-icons/lucide/download';
import graduationCap from '@iconify-icons/lucide/graduation-cap';
import network from '@iconify-icons/lucide/network';
import shieldCheck from '@iconify-icons/lucide/shield-check';
import sparkles from '@iconify-icons/lucide/sparkles';
import trophy from '@iconify-icons/lucide/trophy';
import userRoundPlus from '@iconify-icons/lucide/user-round-plus';
import usersRound from '@iconify-icons/lucide/users-round';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';

const completedSteps = [
  {
    title: 'Company profile',
    detail: 'Northwind Logistics · GSTIN verified',
    route: '/core-settings/company-profile?edit=1',
  },
  {
    title: 'Entities and sub-entities',
    detail: '3 entities · 5 sub-entities',
    route: '/core-settings/entities',
  },
  {
    title: 'Departments and sub-departments',
    detail: '6 departments · 9 sub-departments',
    route: '/core-settings/departments',
  },
  { title: 'Cells', detail: '2 cells', route: '/core-settings/entities' },
  {
    title: 'Grades and designations',
    detail: '4 grades · 18 designations',
    route: '/core-settings/designations',
  },
  {
    title: 'Countries and states',
    detail: 'India · 4 states',
    route: '/core-settings/countries-states',
  },
];

const completionBadges = [
  { label: 'Identity set', icon: badgeCheck },
  { label: 'Structure builder', icon: network },
  { label: 'Team mapper', icon: usersRound },
  { label: 'Pod starter', icon: briefcaseBusiness },
  { label: 'Career architect', icon: graduationCap },
  { label: 'Compliance ready', icon: shieldCheck },
];

export default function SetupCompletePage() {
  const navigate = useNavigate();
  const [notice, setNotice] = useState('');

  return (
    <section className="core-page core-page--complete">
      <p className="core-complete-breadcrumb">Core settings / Setup overview</p>

      <section className="core-complete-hero" aria-labelledby="setup-complete-title">
        <div className="core-complete-hero__main">
          <span className="core-complete-hero__trophy" aria-hidden="true">
            <Icon icon={trophy} />
          </span>
          <div className="core-complete-hero__copy">
            <div className="core-complete-status">
              <StatusChip variant="success">
                <Icon icon={check} aria-hidden="true" />
                Setup complete
              </StatusChip>
              <span className="core-complete-status__points">
                <Icon icon={trophy} aria-hidden="true" />
                600 / 600 pts
              </span>
              <span className="core-complete-status__level">
                <Icon icon={badgeCheck} aria-hidden="true" />
                Level 6 · Org master
              </span>
            </div>
            <h1 id="setup-complete-title">Northwind Logistics is set up</h1>
            <p>
              All 6 steps are complete. Your structure is ready for employees, attendance, leave and
              payroll.
            </p>
            <small>Completed on 8 Dec 2026 by Abhishek Dalal.</small>
          </div>
          <div className="core-complete-hero__actions">
            <Button
              size="small"
              variant="secondary"
              onClick={() => setNotice('PDF export is not connected in this preview.')}
            >
              <Icon icon={download} aria-hidden="true" />
              Download summary (PDF)
            </Button>
            <Button
              size="small"
              onClick={() =>
                setNotice(
                  'Employee onboarding is outside the Core Settings screens in this preview.',
                )
              }
            >
              <Icon icon={userRoundPlus} aria-hidden="true" />
              Add employees
            </Button>
          </div>
        </div>

        <div className="core-complete-badges" aria-label="Completion badges">
          {completionBadges.map(({ label, icon }, index) => (
            <span className={`core-complete-badge core-complete-badge--${index}`} key={label}>
              <Icon icon={icon} aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      </section>

      <div className="core-complete-layout">
        <section className="core-complete-next" aria-labelledby="core-complete-next-title">
          <header className="core-complete-section-heading">
            <h2 id="core-complete-next-title">What to do next</h2>
            <p>These modules use the structure you just built.</p>
          </header>
          <div className="core-complete-next-grid">
            <article className="core-complete-next-card core-complete-next-card--recommended">
              <span className="core-complete-next-card__icon" aria-hidden="true">
                <Icon icon={userRoundPlus} />
              </span>
              <div className="core-complete-next-card__copy">
                <div className="core-complete-next-card__title">
                  <strong>Add employees</strong>
                  <span>Recommended next</span>
                </div>
                <p>
                  Invite your team or import them from Excel. Each employee is linked to an entity,
                  department and designation.
                </p>
                <Button size="small" onClick={() => navigate('/core-settings/first-login')}>
                  Start onboarding
                  <Icon icon={chevronRight} aria-hidden="true" />
                </Button>
              </div>
            </article>
            <article className="core-complete-next-card">
              <span
                className="core-complete-next-card__icon core-complete-next-card__icon--teal"
                aria-hidden="true"
              >
                <Icon icon={calendarClock} />
              </span>
              <div className="core-complete-next-card__copy">
                <strong>Set up attendance and shifts</strong>
                <p>Working hours, shift timings and attendance rules for each entity.</p>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={() => setNotice('Attendance setup is not available in this preview.')}
                >
                  Set up <Icon icon={chevronRight} aria-hidden="true" />
                </Button>
              </div>
            </article>
            <article className="core-complete-next-card">
              <span
                className="core-complete-next-card__icon core-complete-next-card__icon--pink"
                aria-hidden="true"
              >
                <Icon icon={calendarHeart} />
              </span>
              <div className="core-complete-next-card__copy">
                <strong>Create leave policies</strong>
                <p>Leave types, yearly quotas and holiday calendars for each state.</p>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={() => setNotice('Leave policy setup is not available in this preview.')}
                >
                  Set up <Icon icon={chevronRight} aria-hidden="true" />
                </Button>
              </div>
            </article>
            <article className="core-complete-next-card">
              <span
                className="core-complete-next-card__icon core-complete-next-card__icon--orange"
                aria-hidden="true"
              >
                <Icon icon={creditCard} />
              </span>
              <div className="core-complete-next-card__copy">
                <strong>Configure payroll</strong>
                <p>Salary structures, PT and LWF from the states you added, and bank details.</p>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={() => setNotice('Payroll setup is not available in this preview.')}
                >
                  Set up <Icon icon={chevronRight} aria-hidden="true" />
                </Button>
              </div>
            </article>
          </div>
        </section>

        <aside className="core-complete-sidebar">
          <section className="core-panel core-complete-steps">
            <header className="core-panel__header">
              <div>
                <h2>Setup steps</h2>
                <p>All done. Edit any step at any time.</p>
              </div>
            </header>
            {completedSteps.map(({ title, detail, route }) => (
              <button
                className="core-complete-row"
                key={title}
                type="button"
                onClick={() => navigate(route)}
              >
                <span className="core-complete-row__check" aria-hidden="true">
                  <Icon icon={check} />
                </span>
                <span>
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </span>
                <span className="core-complete-row__edit">Edit</span>
              </button>
            ))}
          </section>

          <section className="core-complete-ai">
            <span className="core-complete-ai__icon" aria-hidden="true">
              <Icon icon={sparkles} />
            </span>
            <div>
              <h2>AI assist check</h2>
              <p>
                2 departments still have no head. Assign one so leave and expense approvals have
                someone to go to.
              </p>
              <Button
                variant="text"
                size="small"
                onClick={() =>
                  setNotice('Department head assignment is not available in this preview.')
                }
              >
                Assign heads
              </Button>
            </div>
          </section>
        </aside>
      </div>

      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
    </section>
  );
}
