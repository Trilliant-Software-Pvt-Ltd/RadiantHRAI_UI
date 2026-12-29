import { Icon } from '@iconify/react';
import usersIcon from '@iconify-icons/lucide/users';
import { Card } from '@/shared/components/ui/Card';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { AuthorizationPageHeader } from '@/admin/feature/authorization/components/AuthorizationPageHeader';
import '@/admin/feature/authorization/components/role-access.css';

export default function EmployeeMappingPage() {
  return (
    <div className="authorization-mapping">
      <AuthorizationPageHeader
        currentTab="employee"
        title="Employee Mapping"
        description="Assign employees to roles and organization entities."
        icon={<Icon icon={usersIcon} />}
      />
      <Card
        title="Mappings"
        description="Configure access assignments for this authorization area."
      >
        <EmptyState
          title="No employee mappings"
          description="Create employee mappings to assign roles and entity access."
        />
      </Card>
    </div>
  );
}
