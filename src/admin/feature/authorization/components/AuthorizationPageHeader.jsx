import { useNavigate } from 'react-router-dom';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { Button } from '@/shared/components/ui/Button';
import './role-access.css';

const authorizationTabs = [
  { id: 'roles', label: 'Role and Access', path: '/authorization/roles' },
  { id: 'entity', label: 'Entity Mapping', path: '/authorization/entity-mapping' },
  { id: 'employee', label: 'Employee Mapping', path: '/authorization/employee-mapping' },
];

export function AuthorizationPageHeader({ currentTab, title, description, icon, actions }) {
  const navigate = useNavigate();
  const currentIndex = authorizationTabs.findIndex((tab) => tab.id === currentTab);
  const activeIndex = currentIndex < 0 ? 0 : currentIndex;
  const activeTab = authorizationTabs[activeIndex];
  const previousTab = authorizationTabs[activeIndex - 1];
  const nextTab = authorizationTabs[activeIndex + 1];

  return (
    <>
      <section className="authorization-progress" aria-label="Authorization navigation progress">
        <div className="authorization-progress__badge">
          <span className="authorization-progress__icon" aria-hidden="true">
            {icon}
          </span>
          <div>
            <span>
              Step {activeIndex + 1} of {authorizationTabs.length} · Authorization
            </span>
            <strong>
              {activeTab.label} <StatusChip variant="warning">In progress</StatusChip>
            </strong>
          </div>
        </div>
        <div
          className="authorization-progress__segments"
          role="progressbar"
          aria-label="Authorization sections"
          aria-valuemin={1}
          aria-valuemax={authorizationTabs.length}
          aria-valuenow={activeIndex + 1}
          aria-valuetext={`Step ${activeIndex + 1} of ${authorizationTabs.length}: ${activeTab.label}`}
        >
          {authorizationTabs.map((tab, index) => (
            <span
              key={tab.id}
              className={
                index < activeIndex
                  ? 'is-complete'
                  : index === activeIndex
                    ? 'is-current'
                    : undefined
              }
            />
          ))}
        </div>
        <strong className="authorization-progress__count">
          {activeIndex + 1} / {authorizationTabs.length} tabs
        </strong>
        <div className="authorization-progress__actions">
          <Button
            size="small"
            variant="secondary"
            disabled={!previousTab}
            aria-label={previousTab ? `Previous: ${previousTab.label}` : 'No previous tab'}
            onClick={() => previousTab && navigate(previousTab.path)}
          >
            ‹ &nbsp; {previousTab?.label ?? 'Previous'}
          </Button>
          <Button
            size="small"
            disabled={!nextTab}
            aria-label={nextTab ? `Next: ${nextTab.label}` : 'No next tab'}
            onClick={() => nextTab && navigate(nextTab.path)}
          >
            {nextTab?.label ?? 'Next'} &nbsp; ›
          </Button>
        </div>
      </section>

      <header className="authorization-page-heading">
        <span className="authorization-page-heading__icon" aria-hidden="true">
          {icon}
        </span>
        <div className="authorization-page-heading__content">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        {actions ? <div className="authorization-page-heading__actions">{actions}</div> : null}
      </header>
    </>
  );
}
