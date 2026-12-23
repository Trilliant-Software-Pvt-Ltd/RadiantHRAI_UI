export const industryOptions = [
  { value: 'information-technology', label: 'Information Technology and Services' },
  { value: 'professional-services', label: 'Professional Services' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'other', label: 'Other' },
];

export const setupSteps = [
  {
    id: 'company-profile',
    number: 1,
    title: 'Organization profile',
    navigationLabel: 'Organization profile',
    route: '/core-settings/company-profile',
    badge: 'Identity set',
    points: 100,
    description: 'Name, contact, address, registration numbers, logo and stamp.',
    status: 'done',
  },
  {
    id: 'entities',
    number: 2,
    title: 'Entities, sub-entities and cells',
    navigationLabel: 'Entities',
    route: '/core-settings/entities',
    badge: 'Structure builder',
    points: 100,
    description: 'Entities, sub-entities and cells within the organization.',
    status: 'done',
  },
  {
    id: 'departments',
    number: 3,
    title: 'Departments and sub-departments',
    navigationLabel: 'Departments',
    route: '/core-settings/departments',
    badge: 'Team mapper',
    points: 100,
    description: 'Functional teams, sub-departments and department heads.',
    status: 'in-progress',
  },
  {
    id: 'designations',
    number: 4,
    title: 'Designations and grades',
    navigationLabel: 'Designations',
    route: '/core-settings/designations',
    badge: 'Career architect',
    points: 100,
    description: 'Job titles with level, salary range and hiring eligibility.',
    status: 'locked',
  },
  {
    id: 'countries-states',
    number: 5,
    title: 'Countries and states',
    navigationLabel: 'Countries and states',
    route: '/core-settings/countries-states',
    badge: 'Compliance ready',
    points: 100,
    description: 'Country defaults and state rules for payroll and compliance.',
    status: 'done',
  },
];

// export const organizationUnits = [
//   {
//     id: 'pimpri',
//     name: 'Pimpri-Chinchwad',
//     kind: 'Entity',
//     code: 'NWL-PCMC',
//     address: 'Office 402, Pentagon Tower, Mumbai-Pune Highway, Maharashtra 411019',
//     children: [
//       {
//         id: 'product-engineering',
//         name: 'Product Engineering',
//         kind: 'Sub-entity',
//         code: 'PCMC-PE',
//         head: 'Asha Rao',
//         children: [
//           {
//             id: 'cloud-ops',
//             name: 'Cloud Ops',
//             kind: 'Cell',
//             code: 'PE-CLOUD',
//             head: 'Rohan Shah',
//           },
//         ],
//       },
//       { id: 'quality-assurance', name: 'Quality Assurance', kind: 'Sub-entity' },
//     ],
//   },
//   {
//     id: 'kharadi',
//     name: 'Kharadi',
//     kind: 'Entity',
//     code: 'NWL-KHD',
//     address: 'Kharadi, Pune, Maharashtra',
//     children: [
//       { id: 'shared-services', name: 'Shared Services', kind: 'Sub-entity' },
//       { id: 'finance-hub', name: 'Finance Hub', kind: 'Sub-entity' },
//     ],
//   },
//   {
//     id: 'hinjewadi',
//     name: 'Hinjewadi',
//     kind: 'Entity',
//     code: 'NWL-HJW',
//     address: 'Hinjewadi, Pune, Maharashtra',
//     children: [{ id: 'sales-west', name: 'Sales West', kind: 'Sub-entity' }],
//   },
//   {
//     id: 'baner',
//     name: 'Baner',
//     kind: 'Entity',
//     code: 'NWL-BNR',
//     address: 'Level 5, Baner Business Bay, Baner Road, Pune, Maharashtra 411045',
//     pinCode: '411045',
//     city: 'Pune',
//     state: 'Maharashtra',
//     stateCode: 'MH',
//     phone: '+91 98220 41567',
//     email: 'baner@northwindlogistics.in',
//     children: [
//       {
//         id: 'operations',
//         name: 'Operations',
//         kind: 'Sub-entity',
//         code: 'BNR-OPS',
//         head: '',
//         children: [
//           {
//             id: 'fleet-control',
//             name: 'Fleet Control',
//             kind: 'Cell',
//             code: 'OPS-FLTCT',
//             head: 'Sameer Joshi',
//           },
//         ],
//       },
//     ],
//   },
// ];

export const departments = [
  {
    id: 'engineering',
    name: 'Engineering',
    code: 'ENG',
    subs: 3,
    people: 112,
    head: 'Ananya Rao · Director, Engineering',
  },
  {
    id: 'human-resources',
    name: 'Human Resources',
    code: 'HR',
    subs: 2,
    people: 9,
    head: 'Organization administrator',
  },
  {
    id: 'finance',
    name: 'Finance',
    code: 'FIN',
    subs: 1,
    people: 14,
    head: 'Organization administrator',
  },
  { id: 'sales', name: 'Sales', code: 'SAL', subs: 2, people: 38, head: 'Unassigned' },
  { id: 'operations', name: 'Operations', code: 'OPS', subs: 0, people: 21, head: 'Unassigned' },
  {
    id: 'marketing',
    name: 'Marketing',
    code: 'MKT',
    subs: 1,
    people: 11,
    head: 'Organization administrator',
  },
];

export const designationGroups = [
  {
    level: 'L5',
    name: 'Lead',
    description: 'Leads a team or a function',
    titles: ['Engineering Manager', 'Tech Lead'],
  },
  {
    level: 'L4',
    name: 'Senior',
    description: 'Owns complex work with little guidance',
    titles: ['Senior Software Engineer', 'Senior HR Executive'],
  },
  {
    level: 'L3',
    name: 'Mid',
    description: 'Works independently on day-to-day work',
    titles: ['Software Engineer', 'HR Executive', 'Accountant'],
  },
  {
    level: 'L2',
    name: 'Junior',
    description: 'Learning the role with guidance',
    titles: ['Associate Engineer'],
  },
];

export const operatingStates = [
  { name: 'Maharashtra', gstCode: '27', shortCode: 'MH', pt: true, lwf: true, employees: 148 },
  { name: 'Karnataka', gstCode: '29', shortCode: 'KA', pt: true, lwf: true, employees: 42 },
  { name: 'Telangana', gstCode: '36', shortCode: 'TS', pt: true, lwf: true, employees: 0 },
  { name: 'Delhi', gstCode: '07', shortCode: 'DL', pt: false, lwf: true, employees: 11 },
];
