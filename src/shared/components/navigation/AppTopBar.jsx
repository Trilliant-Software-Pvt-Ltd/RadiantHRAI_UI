export function AppTopBar({
  brand,
  organization,
  onOrganizationClick,
  organizationIcon,
  searchIcon,
  chevronIcon,
  search,
  actions,
  profile,
  children,
  className = '',
}) {
  return (
    <header className={`app-topbar ${className}`.trim()}>
      <div className="app-topbar__brand">{brand}</div>
      {organization ? (
        <button
          className="app-topbar__organization"
          type="button"
          onClick={onOrganizationClick}
          aria-label={`Current organization: ${organization}`}
        >
          {organizationIcon ? (
            <span className="app-topbar__organization-icon" aria-hidden="true">
              {organizationIcon}
            </span>
          ) : null}
          <span>{organization}</span>
          {chevronIcon ? (
            <span className="app-topbar__chevron" aria-hidden="true">
              {chevronIcon}
            </span>
          ) : (
            <span className="app-topbar__chevron" aria-hidden="true" />
          )}
        </button>
      ) : null}
      {search ? (
        <div className="app-topbar__search">
          {searchIcon ? <span aria-hidden="true">{searchIcon}</span> : null}
          {search}
        </div>
      ) : (
        <div className="app-topbar__spacer" />
      )}
      {actions ? <div className="app-topbar__actions">{actions}</div> : null}
      {profile ? <div className="app-topbar__profile">{profile}</div> : null}
      {children}
    </header>
  );
}
