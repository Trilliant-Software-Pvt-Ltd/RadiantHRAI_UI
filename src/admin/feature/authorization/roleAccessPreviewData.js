export const previewModules = [
  {
    id: 'core',
    name: 'Core Settings',
    screens: [
      'Organization',
      'Entity',
      'Sub Entity',
      'Department',
      'Designation',
      'Grade',
      'Location',
      'Country',
      'State',
      'Company Profile',
      'Setup Overview',
    ],
  },
  { id: 'authorization', name: 'Authorization', screens: ['Roles', 'Permissions', 'Assignments'] },
  {
    id: 'onboarding',
    name: 'Onboarding',
    screens: ['Candidates', 'Offers', 'Joining', 'Documents', 'Checklist'],
  },
  {
    id: 'attendance',
    name: 'Attendance',
    screens: ['Attendance', 'Shifts', 'Schedules', 'Regularization'],
  },
  { id: 'payroll', name: 'Payroll', screens: ['Payroll', 'Salary', 'Payslips'] },
  { id: 'leave', name: 'Leave', screens: ['Leave Requests'] },
];

export const previewEmployees = [
  { id: 'employee-1', name: 'Alex Morgan', role: 'System Admin' },
  { id: 'employee-2', name: 'Taylor Reed', role: 'Employee' },
  { id: 'employee-3', name: 'Jordan Lee', role: 'Employee' },
];

const sampleAccess = {
  core: { enabled: true, menu: true, formsEnabled: true, forms: ['Organization', 'Entity'] },
};

export const previewRoles = [
  { id: 'basic', name: 'Basic', description: 'Limited access', active: true },
  { id: 'employee', name: 'Employee', description: 'Access to attendance and leave', active: true },
  { id: 'executive', name: 'HR Executive', description: 'HR operations', active: false },
  {
    id: 'manager',
    name: 'HR Manager',
    description: 'Manage HR access',
    active: true,
    access: sampleAccess,
    permission: 'read-write',
  },
  {
    id: 'admin',
    name: 'System Admin',
    description: 'Administrative access',
    active: true,
    employees: ['employee-1'],
  },
];
