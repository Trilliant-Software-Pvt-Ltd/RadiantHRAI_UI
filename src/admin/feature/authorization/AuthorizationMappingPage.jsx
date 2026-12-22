import { Card } from '@/shared/components/ui/Card';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { Icon } from '@iconify/react';
import buildingIcon from '@iconify-icons/lucide/building-2';
import usersIcon from '@iconify-icons/lucide/users';
import { AuthorizationPageHeader } from '@/admin/feature/authorization/AuthorizationPageHeader';
import './role-access.css';

const mappingContent = {
  entity: {
    id: 'entity',
    title: 'Entity Mapping',
    description: 'Map roles and permissions to organization entities.',
    icon: buildingIcon,
    emptyTitle: 'No entity mappings',
    emptyDescription: 'Create entity mappings to control access for each organization entity.',
  },
  employee: {
    id: 'employee',
    title: 'Employee Mapping',
    description: 'Assign employees to roles and organization entities.',
    icon: usersIcon,
    emptyTitle: 'No employee mappings',
    emptyDescription: 'Create employee mappings to assign roles and entity access.',
  },
};

export default function AuthorizationMappingPage({ mappingType }) {
  const content = mappingContent[mappingType] ?? mappingContent.entity;

  return (
    <div className="authorization-mapping">
      <AuthorizationPageHeader
        currentTab={content.id}
        title={content.title}
        description={content.description}
        icon={<Icon icon={content.icon} />}
      />
      <Card
        title="Mappings"
        description="Configure access assignments for this authorization area."
      >
        <EmptyState title={content.emptyTitle} description={content.emptyDescription} />
      </Card>
    </div>
  );
}
