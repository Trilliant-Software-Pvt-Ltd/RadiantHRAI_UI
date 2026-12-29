import { Icon } from '@iconify/react';
import chevronRight from '@iconify-icons/lucide/chevron-right';
import info from '@iconify-icons/lucide/info';
import lock from '@iconify-icons/lucide/lock';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { StatusChip } from '@/shared/components/ui/StatusChip';

export function AttendanceSectionPreview({ section, onContinueSetup }) {
  return (
    <>
      <Card className="attendance-operations-locked">
        <span className="attendance-operations-locked__icon" aria-hidden="true">
          <Icon icon={lock} />
        </span>
        <div className="attendance-operations-locked__copy">
          <h2>{section.lockedTitle}</h2>
          <p>{section.lockedDescription}</p>
          <small>Preview only: setup progress is not connected.</small>
        </div>
        <Button
          size="small"
          icon={<Icon icon={chevronRight} />}
          iconPosition="end"
          onClick={onContinueSetup}
        >
          Continue setup
        </Button>
      </Card>

      <Card
        className="attendance-operations-list"
        title="What you will do here"
        description={section.listDescription}
      >
        {section.items.map((item) => (
          <div className="attendance-operations-row" key={item.title}>
            <span className="attendance-operations-row__icon" aria-hidden="true">
              <Icon icon={item.icon} />
            </span>
            <div className="attendance-operations-row__copy">
              <strong>{item.title}</strong>
              <p>{item.description}</p>
            </div>
            <StatusChip variant="neutral">{item.frequency}</StatusChip>
          </div>
        ))}
      </Card>

      {section.alert ? (
        <AlertBanner
          className="attendance-operations-leave"
          icon={<Icon icon={info} />}
          title={section.alert.title}
          description={section.alert.description}
        />
      ) : null}
    </>
  );
}
