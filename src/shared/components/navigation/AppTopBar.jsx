export function AppTopBar({
  brand,
  leading,
  organization,
  onOrganizationClick,
  organizationButtonRef,
  organizationMenuOpen,
  organizationMenuId,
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
      {leading}
      {organization ? (
        onOrganizationClick ? (
          <button
            ref={organizationButtonRef}
            className="app-topbar__organization"
            type="button"
            onClick={onOrganizationClick}
            aria-label={`Current organization: ${organization}`}
            aria-haspopup="menu"
            aria-expanded={organizationMenuOpen}
            aria-controls={organizationMenuId}
          >
            {organizationIcon ? (
              <span className="app-topbar__organization-icon" aria-hidden="true">
                {organizationIcon}
              </span>
            ) : null}
            <span>{organization}</span>
            <span className="app-topbar__chevron" aria-hidden="true">
              {chevronIcon}
            </span>
          </button>
        ) : (
          <span className="app-topbar__organization">
            {organizationIcon ? (
              <span className="app-topbar__organization-icon" aria-hidden="true">
                {organizationIcon}
              </span>
            ) : null}
            <span>{organization}</span>
          </span>
        )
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
