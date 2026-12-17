import { useNavigate, useOutletContext } from 'react-router-dom';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { setupSteps } from '@/admin/feature/core-settings/data/coreSettingsData';

export function SetupProgress({ step, icon, previous, next }) {
  const navigate = useNavigate();
  const outletContext = useOutletContext();
  const currentStep = setupSteps[step - 1];
  const previousStep = setupSteps[step - 2];
  const nextStep = setupSteps[step];
  const totalPoints = setupSteps.reduce((total, item) => total + item.points, 0);
  const earnedPoints = setupSteps.reduce(
    (total, item) => total + (item.status === 'done' ? item.points : 0),
    0,
  );
  const previousAction =
    previous ??
    (previousStep
      ? { label: previousStep.navigationLabel, to: previousStep.route }
      : { label: 'Setup overview', to: '/core-settings/setup' });
  const nextAction =
    next ??
    (nextStep
      ? { label: nextStep.navigationLabel, to: nextStep.route }
      : { label: 'Complete setup', to: '/core-settings/complete' });
  const navigateTo = (action) => {
    if (action.to === '/core-settings/setup') {
      outletContext?.setShowSetupPreview?.(true);
    }
    navigate(action.to);
  };

  return (
    <section className="core-profile-progress" aria-label="Sample setup progress">
      <div className="core-profile-progress__badge">
        <span className="core-profile-progress__icon" aria-hidden="true">
          {icon}
        </span>
        <div>
          <span>
            Step {step} of {setupSteps.length} · badge
          </span>
          <strong>
            {currentStep.badge}{' '}
            <StatusChip variant={currentStep.status === 'done' ? 'success' : 'points'}>
              {currentStep.status === 'done' ? 'Earned' : `+${currentStep.points} pts`}
            </StatusChip>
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
        {earnedPoints} / {totalPoints} pts
      </strong>
      <div className="core-profile-progress__actions">
        <Button size="small" variant="secondary" onClick={() => navigateTo(previousAction)}>
          ‹ &nbsp; {previousAction.label}
        </Button>
        <Button size="small" onClick={() => navigateTo(nextAction)}>
          {nextAction.label} &nbsp; ›
        </Button>
      </div>
    </section>
  );
}
