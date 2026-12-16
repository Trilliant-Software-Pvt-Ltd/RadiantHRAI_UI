export function SideNavigation({
  items = [],
  activeId,
  onNavigate,
  label = 'Primary navigation',
  className = '',
}) {
  return (
    <nav className={`side-navigation ${className}`.trim()} aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id}
          className={`side-navigation__item${item.id === activeId ? ' is-active' : ''}`}
          type="button"
          aria-current={item.id === activeId ? 'page' : undefined}
          disabled={item.disabled}
          onClick={() => onNavigate?.(item)}
        >
          <span className="side-navigation__icon" aria-hidden="true">
            {item.icon}
          </span>
          <span className="side-navigation__label">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
