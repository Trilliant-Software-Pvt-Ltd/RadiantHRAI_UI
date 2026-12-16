import { useNavigate } from 'react-router-dom';
import { Button } from '@/shared/components/ui/Button';
import { setupSteps } from '@/admin/feature/core-settings/data/coreSettingsData';

export function SetupProgress({ step, icon, previous, next }) {
  const navigate = useNavigate();
  const currentStep = setupSteps[step - 1];

  return (
    <section className="core-profile-progress" aria-label="Sample setup progress">
      <div className="core-profile-progress__badge">
        <span className="core-profile-progress__icon" aria-hidden="true">
          {icon}
        </span>
        <div>
          <span>Step {step} of 6 · badge</span>
          <strong>
            {currentStep.badge}{' '}
            <span
              className={`core-pill core-pill--${currentStep.status === 'done' ? 'success' : 'warning'}`}
            >
              {currentStep.status === 'done' ? 'Earned' : `+${currentStep.points} pts`}
            </span>
          </strong>
        </div>
      </div>
      <div className="core-profile-progress__segments" aria-hidden="true">
        {setupSteps.map((item) => (
          <span key={item.id} className={`core-profile-progress__segment--${item.status}`} />
        ))}
      </div>
      <strong className="core-profile-progress__score">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M8 3h8v5a4 4 0 0 1-8 0V3ZM8 5H5v2a4 4 0 0 0 3 4m8-6h3v2a4 4 0 0 1-3 4M12 12v5m-4 3h8m-7-3h6" />
        </svg>
        300 / 600 pts
      </strong>
      <div className="core-profile-progress__actions">
        <Button size="small" variant="secondary" onClick={() => navigate(previous.to)}>
          ‹ &nbsp; {previous.label}
        </Button>
        <Button size="small" onClick={() => navigate(next.to)}>
          {next.label} &nbsp; ›
        </Button>
      </div>
    </section>
  );
}
