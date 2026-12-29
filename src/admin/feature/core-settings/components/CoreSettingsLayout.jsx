import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from '@iconify/react';
import lockKeyhole from '@iconify-icons/lucide/lock-keyhole';
import settings from '@iconify-icons/lucide/settings';
import trophy from '@iconify-icons/lucide/trophy';
import x from '@iconify-icons/lucide/x';
import { AppTopBar } from '@/shared/components/navigation/AppTopBar';
import { AccountMenu } from '@/shared/components/navigation/AccountMenu';
import { SideNavigation } from '@/shared/components/navigation/SideNavigation';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import { AICopilotButton } from '@/shared/components/ui/AICopilotButton';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import {
  durations,
  motionTransition,
  PageTransition,
  PresenceSurface,
  useAppReducedMotion,
} from '@/shared/components/animations';
import { setupSteps } from '@/admin/feature/core-settings/data/coreSettingsData';
import { GradePreviewProvider } from '@/admin/feature/core-settings/components/GradePreviewStore';
import { mapOrganizationSelection } from '@/admin/mappers/core-settings/coresettingMapper';
import { useAuthStore } from '@/core/auth/authStore';
import { useLogout } from '@/features/auth/hooks/useLogout';
import { colorThemes, useThemeStore } from '@/core/theme/themeStore';
import './core-settings.css';

import { useOrganizationList } from '../hooks/useOrganizationList';

const navigationIcons = {
  home: <path d="M3 11 12 4l9 7M5 10v10h14V10M9 20v-6h6v6" />,
  inbox: <path d="M5 5h14l3 9v5H2v-5l3-9ZM2 14h6l2 3h4l2-3h6" />,
  'core-settings': (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M10 2h4l.6 2.4 2 .8 2.1-1.3 2.8 2.8-1.3 2.1.8 2L23 11v4l-2.4.6-.8 2 1.3 2.1-2.8 2.8-2.1-1.3-2 .8L14 24h-4l-.6-2.4-2-.8-2.1 1.3-2.8-2.8 1.3-2.1-.8-2L1 15v-4l2.4-.6.8-2L2.9 6.3l2.8-2.8 2.1 1.3 2-.8L10 2Z" />
    </>
  ),
  onboarding: (
    <>
      <circle cx="9" cy="7" r="3" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2M19 9v6m-3-3h6" />
    </>
  ),
  attendance: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  payroll: <path d="M3 7h18v12H3zM3 10h18M6 15h4M17 15h1" />,
  authorization: <path d="M12 2 20 5v6c0 5-3 8-8 11-5-3-8-6-8-11V5l8-3Z" />,
};

function NavigationIcon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {navigationIcons[name]}
    </svg>
  );
}

const mainNavigation = [
  { id: 'home', label: 'Home', icon: <NavigationIcon name="home" />, to: '/core-settings/setup' },
  { id: 'inbox', label: 'Inbox', icon: <NavigationIcon name="inbox" />, disabled: true },
  {
    id: 'core-settings',
    label: 'Core settings',
    icon: <NavigationIcon name="core-settings" />,
    to: '/core-settings/setup',
  },
  {
    id: 'onboarding',
    label: 'Onboarding',
    icon: <NavigationIcon name="onboarding" />,
    disabled: true,
  },
  {
    id: 'attendance',
    label: 'Attendance',
    icon: <NavigationIcon name="attendance" />,
    to: '/attendance/configuration',
  },
  { id: 'payroll', label: 'Payroll', icon: <NavigationIcon name="payroll" />, disabled: true },
  {
    id: 'authorization',
    label: 'Authorization',
    icon: <NavigationIcon name="authorization" />,
    to: '/authorization/roles',
  },
];

const settingsNavigation = [
  { label: 'Setup overview', to: '/core-settings/setup', match: 'setup' },
  { label: 'Organization profile', to: '/core-settings/company-profile', match: 'company-profile' },
  { label: 'Entities', to: '/core-settings/entities', match: 'entities' },
  { label: 'Departments', to: '/core-settings/departments', match: 'departments' },
  { label: 'Grades', to: '/core-settings/grades', match: 'grades' },
  { label: 'Designations', to: '/core-settings/designations', match: 'designations' },
  {
    label: 'Countries and states',
    to: '/core-settings/countries-states',
    match: 'countries-states',
  },
];

const authorizationNavigation = [
  { label: 'Role and Access', to: '/authorization/roles', match: 'roles' },
  { label: 'Entity Mapping', to: '/authorization/entity-mapping', match: 'entity-mapping' },
  { label: 'Employee Mapping', to: '/authorization/employee-mapping', match: 'employee-mapping' },
];

function CopilotPreview() {
  const [noticeOpen, setNoticeOpen] = useState(false);

  return (
    <>
      {noticeOpen ? (
        <div className="core-copilot-notice">
          <span role="status">AI Copilot is not available in this preview.</span>
          <button
            type="button"
            aria-label="Dismiss AI Copilot notice"
            onClick={() => setNoticeOpen(false)}
          >
            <Icon icon={x} aria-hidden="true" />
          </button>
        </div>
      ) : null}
      <AICopilotButton onClick={() => setNoticeOpen(true)} />
    </>
  );
}

function OrganizationLogo({ organization, className = 'core-organization-mark' }) {
  const name = organization?.RDHR0000IName || 'Organization';

  const logo = organization?.RDHR0000ILogo;

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  // Supports URL and base64 image values
  const logoSrc = logo
    ? logo.startsWith('data:') || logo.startsWith('http')
      ? logo
      : `data:image/png;base64,${logo}`
    : null;

  return (
    <span className={`${className}${logoSrc ? ' core-organization-mark--image' : ''}`}>
      {logoSrc ? (
        <img
          src={logoSrc}
          alt={`${name} logo`}
          onError={(event) => {
            event.currentTarget.style.display = 'none';
          }}
        />
      ) : (
        initials || 'OR'
      )}
    </span>
  );
}

export default function CoreSettingsLayout() {
  const [organizationMenuOpen, setOrganizationMenuOpen] = useState(false);
  const [showSetupPreview, setShowSetupPreview] = useState(false);
  const shellRef = useRef(null);
  const organizationButtonRef = useRef(null);
  const organizationMenuRef = useRef(null);
  const organizationMenuId = useId();
  const indicatorId = useId();
  const reduced = useAppReducedMotion();
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useLogout();
  const preference = useThemeStore((state) => state.preference);
  const colorTheme = useThemeStore((state) => state.colorTheme);
  const setMode = useThemeStore((state) => state.setMode);
  const setColorTheme = useThemeStore((state) => state.setColorTheme);
  const {
    organizations,
    selectedOrganization,
    loading: organizationLoading,
    error: organizationError,
    selectOrganization,
    refreshOrganizations,
  } = useOrganizationList();
  const setupOverviewAvailable =
    showSetupPreview || (!organizationLoading && !organizationError && organizations.length > 0);
  const activePath = `${location.pathname}${location.hash}`;
  const hasMatchingNavigation = settingsNavigation.some((item) => item.to === activePath);
  const isAuthorizationRoute = location.pathname.startsWith('/authorization/');
  const isCoreSettingsRoute = location.pathname.startsWith('/core-settings/');
  const isAttendanceRoute = location.pathname.startsWith('/attendance/');
  const isWizardRoute = location.pathname.startsWith('/core-settings/organization/');
  const showSetupSubnavigation =
    (isCoreSettingsRoute || isAuthorizationRoute) &&
    !isAttendanceRoute &&
    location.pathname !== '/core-settings/first-login' &&
    !isWizardRoute;
  const isWelcomeRoute =
    location.pathname === '/core-settings/first-login' ||
    (location.pathname === '/core-settings/setup' && !setupOverviewAvailable);
  const onboardingLayout = isWizardRoute || isWelcomeRoute;

  useLayoutEffect(() => {
    const shell = shellRef.current;
    const topbar = shell?.querySelector('.core-topbar');
    if (!shell || !topbar) return undefined;

    const syncTopbarHeight = () => {
      const height = `${topbar.getBoundingClientRect().height}px`;
      if (shell.style.getPropertyValue('--core-topbar-height') !== height) {
        shell.style.setProperty('--core-topbar-height', height);
      }
    };
    syncTopbarHeight();

    const observer = window.ResizeObserver ? new window.ResizeObserver(syncTopbarHeight) : null;
    observer?.observe(topbar, { box: 'border-box' });
    window.addEventListener('resize', syncTopbarHeight);
    window.addEventListener('scroll', syncTopbarHeight, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncTopbarHeight);
      window.removeEventListener('scroll', syncTopbarHeight);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!organizationMenuOpen) return undefined;
    const handlePointer = (event) => {
      if (
        !organizationButtonRef.current?.contains(event.target) &&
        !organizationMenuRef.current?.contains(event.target)
      ) {
        setOrganizationMenuOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOrganizationMenuOpen(false);
        organizationButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [organizationMenuOpen]);

  const accountMenu = (
    <AccountMenu
      name={user?.name}
      organization={onboardingLayout ? undefined : 'Northwind Logistics'}
      preference={preference}
      colorTheme={colorTheme}
      colorThemes={colorThemes}
      onModeChange={setMode}
      onColorChange={setColorTheme}
      onOpen={() => setOrganizationMenuOpen(false)}
      onAppearanceSettings={() => {
        if (location.pathname !== '/settings/appearance') {
          navigate('/settings/appearance', {
            state: { returnTo: `${location.pathname}${location.search}${location.hash}` },
          });
        }
      }}
      onSignOut={() => {
        if (!logout.isPending) logout.mutate();
      }}
    />
  );

  return (
    <div ref={shellRef} className={`core-shell${isWizardRoute ? ' core-shell--onboarding' : ''}`}>
      {isWizardRoute ? (
        <AppTopBar
          className="core-topbar core-topbar--wizard"
          brand={
            <span className="core-wordmark core-wordmark--compact">
              <span className="core-brand-mark" aria-hidden="true">
                N
              </span>
            </span>
          }
          leading={
            <div className="core-topbar__wizard-title">
              <strong>Add organization</strong>
              <StatusChip variant="warning">
                <Icon icon={trophy} aria-hidden="true" />
                Earn your first badge: Identity set
              </StatusChip>
            </div>
          }
          actions={
            <button
              className="core-topbar__wizard-exit"
              type="button"
              onClick={() => navigate('/core-settings/setup')}
            >
              <Icon icon={x} aria-hidden="true" />
              Exit setup
            </button>
          }
        />
      ) : (
        <AppTopBar
          className="core-topbar"
          brand={
            <span className="core-wordmark">
              <span className="core-brand-mark" aria-hidden="true">
                N
              </span>
              <span>
                <strong>Northwind</strong>
                <small>LOGISTICS</small>
              </span>
            </span>
          }
          organization={
            selectedOrganization?.RDHR0000IName ||
            (organizationLoading
              ? 'Loading organizations...'
              : organizationError
                ? 'Unable to load organizations'
                : 'No organization yet')
          }
          organizationIcon={
            <svg
              className="core-header-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <rect x="5" y="3" width="14" height="18" rx="1" />
              <path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1m-4 6v-3h2v3" />
            </svg>
          }
          onOrganizationClick={() => setOrganizationMenuOpen((open) => !open)}
          organizationButtonRef={organizationButtonRef}
          organizationMenuOpen={organizationMenuOpen}
          organizationMenuId={organizationMenuId}
          chevronIcon={<span className="core-chevron" />}
          search={
            <SearchInput
              label="Search employees, settings, actions"
              placeholder="Search employees, settings, actions"
            />
          }
          searchIcon={<span className="core-search-icon" />}
          actions={
            <>
              <button className="core-icon-button" type="button" aria-label="Notifications">
                <svg
                  className="core-header-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  aria-hidden="true"
                >
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-2 7-2 9h16c0-2-2-2-2-9ZM10 20h4" />
                </svg>
              </button>
              <button className="core-icon-button" type="button" aria-label="Settings">
                <Icon icon={settings} className="core-header-icon" aria-hidden="true" />
              </button>
              <ThemeToggle className="core-theme-toggle" />
            </>
          }
          profile={accountMenu}
        >
          {/* <AnimatePresence>
            {organizationMenuOpen && !isWelcomeRoute ? (
              <PresenceSurface
                ref={organizationMenuRef}
                variant="menu"
                duration={durations.overlay}
                id={organizationMenuId}
                className="core-org-menu"
                role="menu"
                aria-label="Organizations"
              >
                <p className="core-org-menu__caption">SWITCH ORGANIZATION</p>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setOrganizationMenuOpen(false)}
                >
                  <span className="core-organization-mark">NW</span>
                  <span>
                    <strong>Northwind Logistics</strong>
                    <small>Current organization</small>
                  </span>
                  <span aria-hidden="true">✓</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOrganizationMenuOpen(false);
                    navigate('/core-settings/first-login');
                  }}
                >
                  <span aria-hidden="true">＋</span>
                  <span>
                    <strong>Manage organizations</strong>
                  </span>
                </button>
              </PresenceSurface>
            ) : null}
          </AnimatePresence> */}

          <AnimatePresence>
            {organizationMenuOpen ? (
              <PresenceSurface
                ref={organizationMenuRef}
                variant="menu"
                duration={durations.overlay}
                id={organizationMenuId}
                className="core-org-menu"
                role="menu"
                aria-label="Organizations"
              >
                <p className="core-org-menu__caption">SWITCH ORGANIZATION</p>

                {/* Loading */}
                {organizationLoading ? (
                  <p className="core-muted">Loading organizations...</p>
                ) : organizationError ? (
                  <p className="core-inline-notice">{organizationError}</p>
                ) : organizations.length === 0 ? (
                  <p className="core-muted">No organizations found.</p>
                ) : (
                  /* Organization List */
                  organizations.map((organization) => {
                    const isSelected =
                      selectedOrganization?.RDHR0000IID === organization.RDHR0000IID;

                    return (
                      <button
                        key={organization.RDHR0000IID}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          selectOrganization(organization);
                          setOrganizationMenuOpen(false);
                          if (
                            location.pathname === '/core-settings/company-profile' &&
                            organization.RDHR0000IID !== selectedOrganization?.RDHR0000IID
                          ) {
                            const search = new URLSearchParams(location.search);
                            search.set('edit', '1');
                            navigate({
                              pathname: location.pathname,
                              search: `?${search.toString()}`,
                              hash: location.hash,
                            });
                          }
                        }}
                      >
                        {/* Organization Logo */}
                        <OrganizationLogo organization={organization} />

                        {/* Organization Details */}
                        <span>
                          <strong>{organization.RDHR0000IName}</strong>

                          <small>
                            {isSelected
                              ? 'Current organization'
                              : organization.ShortName || 'Organization'}
                          </small>
                        </span>

                        {/* Selected Indicator */}
                        {isSelected && <span aria-hidden="true">✓</span>}
                      </button>
                    );
                  })
                )}

                {/* Manage Organizations */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOrganizationMenuOpen(false);
                    navigate('/core-settings/first-login');
                  }}
                >
                  <span aria-hidden="true">＋</span>

                  <span>
                    <strong>Manage organizations</strong>
                  </span>
                </button>
              </PresenceSurface>
            ) : null}
          </AnimatePresence>
        </AppTopBar>
      )}

      {isWizardRoute ? null : (
        <aside className="core-rail">
          <SideNavigation
            className="core-navigation"
            label="Application areas"
            activeId={
              location.pathname === '/settings/appearance'
                ? undefined
                : isAttendanceRoute
                  ? 'attendance'
                  : isAuthorizationRoute
                    ? 'authorization'
                    : 'core-settings'
            }
            items={mainNavigation}
            onNavigate={(item) => item.to && navigate(item.to)}
          />
        </aside>
      )}

      <div className="core-main">
        {showSetupSubnavigation ? (
          <nav
            className="core-subnav"
            aria-label={isAuthorizationRoute ? 'Authorization sections' : 'Core settings sections'}
          >
            {(isAuthorizationRoute ? authorizationNavigation : settingsNavigation).map((item) => {
              const active =
                activePath === item.to || (!hasMatchingNavigation && item.to === location.pathname);
              const locked = isWelcomeRoute && item.match !== 'setup';
              const step = setupSteps.find((entry) => entry.id === item.match);
              const status =
                setupOverviewAvailable && ['done', 'in-progress'].includes(step?.status)
                  ? step.status
                  : null;
              return locked ? (
                <button
                  key={item.label}
                  type="button"
                  disabled
                  title="Available after completing the organization setup preview"
                >
                  {item.label}
                  <Icon icon={lockKeyhole} className="core-subnav__lock" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  key={item.label}
                  to={item.match === 'company-profile' ? `${item.to}?edit=1` : item.to}
                  className={active ? 'is-active' : undefined}
                  aria-current={active ? 'page' : undefined}
                >
                  {item.label}
                  {active ? (
                    <motion.span
                      className="core-subnav__indicator"
                      layoutId={indicatorId}
                      transition={motionTransition(durations.content, reduced)}
                      aria-hidden="true"
                    />
                  ) : null}
                  {status ? (
                    <span
                      className={`core-subnav__status core-subnav__status--${status}`}
                      aria-label={
                        status === 'done' ? 'Complete (preview)' : 'In progress (preview)'
                      }
                    >
                      {status === 'done' ? '✓' : null}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        ) : null}

        <GradePreviewProvider
          key={
            selectedOrganization?.RDHR0000IID_Encrypted ??
            selectedOrganization?.RDHR0000IID ??
            'preview'
          }
        >
          <PageTransition className="core-content" pageKey={location.pathname}>
            {logout.isError && (
              <p className="core-inline-notice" role="alert">
                Sign-out failed. You are still signed in. Please try again.
              </p>
            )}
            <Outlet
              context={{
                showSetupPreview: setupOverviewAvailable,
                setShowSetupPreview,
                selectedOrganization: mapOrganizationSelection(selectedOrganization),
                organizationLoading,
                organizationError,
                refreshOrganizations,
              }}
            />
          </PageTransition>
        </GradePreviewProvider>
      </div>
      <CopilotPreview key={location.pathname} />
    </div>
  );
}
