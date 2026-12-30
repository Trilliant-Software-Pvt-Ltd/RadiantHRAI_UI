import { useLocation, useNavigate } from 'react-router-dom';

const sections = {
  'core-settings': [
    ['Setup overview', 'setup'],
    ['Organization profile', 'company-profile'],
    ['Entities', 'entities'],
    ['Departments', 'departments'],
    ['Grades', 'grades'],
    ['Designations', 'designations'],
    ['Countries and states', 'countries-states'],
  ],
  authorization: [
    ['Role and Access', 'roles'],
    ['Entity Mapping', 'entity-mapping'],
    ['Employee Mapping', 'employee-mapping'],
  ],
};

export function useStaticNavigationMenu() {
  const section = useLocation().pathname.split('/')[1];
  const navigate = useNavigate();
  return {
    menus: [
      { id: 1, name: 'Core Setting' },
      { id: 2, name: 'Authorization' },
    ],
    activeMenuId: section === 'authorization' ? 2 : 1,
    openMenu: (menu) => navigate(menu.id === 2 ? '/authorization/roles' : '/core-settings/setup'),
    items: (sections[section] ?? []).map(([label, match]) => ({
      id: match,
      label,
      match,
      to: `/${section}/${match}`,
    })),
    loading: false,
    error: null,
    unavailable: false,
    retry: () => {},
  };
}
