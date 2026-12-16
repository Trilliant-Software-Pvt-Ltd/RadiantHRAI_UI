export const setupSteps = [
  {
    id: 'company-profile',
    number: 1,
    title: 'Company profile',
    badge: 'Identity set',
    points: 100,
    description: 'Name, contact, address, registration numbers, logo and stamp.',
    status: 'done',
  },
  {
    id: 'entities',
    number: 2,
    title: 'Entities and sub-entities',
    badge: 'Structure builder',
    points: 100,
    description: 'Legal or operating units under the organization.',
    status: 'done',
  },
  {
    id: 'departments',
    number: 3,
    title: 'Departments and sub-departments',
    badge: 'Team mapper',
    points: 100,
    description: 'Functional teams, sub-departments and department heads.',
    status: 'in-progress',
  },
  {
    id: 'cells',
    number: 4,
    title: 'Cells',
    badge: 'Pod starter',
    points: 100,
    description: 'Small working groups inside an entity.',
    status: 'locked',
  },
  {
    id: 'designations',
    number: 5,
    title: 'Designations and grades',
    badge: 'Career architect',
    points: 100,
    description: 'Job titles with level, salary range and hiring eligibility.',
    status: 'locked',
  },
  {
    id: 'countries-states',
    number: 6,
    title: 'Countries and states',
    badge: 'Compliance ready',
    points: 100,
    description: 'Country defaults and state rules for payroll and compliance.',
    status: 'done',
  },
];

export const organizationUnits = [
  {
    id: 'pimpri',
    name: 'Pimpri-Chinchwad',
    kind: 'Entity',
    code: 'NWL-PCMC',
    address: 'Office 402, Pentagon Tower, Mumbai-Pune Highway, Maharashtra 411019',
    children: [
      { id: 'product-engineering', name: 'Product Engineering', kind: 'Sub-entity' },
      { id: 'cloud-ops', name: 'Cloud Ops', kind: 'Cell' },
      { id: 'quality-assurance', name: 'Quality Assurance', kind: 'Sub-entity' },
    ],
  },
  {
    id: 'kharadi',
    name: 'Kharadi',
    kind: 'Entity',
    code: 'NWL-KHD',
    address: 'Kharadi, Pune, Maharashtra',
    children: [
      { id: 'shared-services', name: 'Shared Services', kind: 'Sub-entity' },
      { id: 'finance-hub', name: 'Finance Hub', kind: 'Cell' },
    ],
  },
  {
    id: 'hinjewadi',
    name: 'Hinjewadi',
    kind: 'Entity',
    code: 'NWL-HJW',
    address: 'Hinjewadi, Pune, Maharashtra',
    children: [{ id: 'sales-west', name: 'Sales West', kind: 'Sub-entity' }],
  },
];

export const departments = [
  { id: 'engineering', name: 'Engineering', code: 'ENG', subs: 3, people: 112, head: 'Unassigned' },
  {
    id: 'human-resources',
    name: 'Human Resources',
    code: 'HR',
    subs: 2,
    people: 9,
    head: 'Unassigned',
  },
  { id: 'finance', name: 'Finance', code: 'FIN', subs: 1, people: 14, head: 'Unassigned' },
  { id: 'sales', name: 'Sales', code: 'SAL', subs: 2, people: 38, head: 'Unassigned' },
  { id: 'operations', name: 'Operations', code: 'OPS', subs: 0, people: 21, head: 'Unassigned' },
  { id: 'marketing', name: 'Marketing', code: 'MKT', subs: 1, people: 11, head: 'Unassigned' },
];

export const designationGroups = [
  { level: 'L5', name: 'Lead', titles: ['Engineering Manager', 'Tech Lead'] },
  {
    level: 'L4',
    name: 'Senior',
    titles: ['Senior Software Engineer', 'Senior HR Executive'],
  },
  { level: 'L3', name: 'Mid', titles: ['Software Engineer', 'HR Executive', 'Accountant'] },
  { level: 'L2', name: 'Junior', titles: ['Associate Engineer'] },
];

export const operatingStates = [
  { name: 'Maharashtra', gstCode: '27', shortCode: 'MH', pt: true, lwf: true, employees: 148 },
  { name: 'Karnataka', gstCode: '29', shortCode: 'KA', pt: true, lwf: true, employees: 42 },
  { name: 'Telangana', gstCode: '36', shortCode: 'TS', pt: true, lwf: true, employees: 0 },
  { name: 'Delhi', gstCode: '07', shortCode: 'DL', pt: false, lwf: true, employees: 11 },
];
