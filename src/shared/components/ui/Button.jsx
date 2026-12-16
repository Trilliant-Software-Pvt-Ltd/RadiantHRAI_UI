const VARIANTS = new Set(['primary', 'secondary', 'text', 'ai', 'danger']);
const SIZES = new Set(['medium', 'small']);

export function Button({
  children,
  variant = 'primary',
  size = 'medium',
  type = 'button',
  icon,
  iconPosition = 'start',
  loading = false,
  className = '',
  disabled = false,
  ...props
}) {
  const tone = VARIANTS.has(variant) ? variant : 'primary';
  const buttonSize = SIZES.has(size) ? size : 'medium';

  return (
    <button
      className={`button button--${tone} button--${buttonSize} ${className}`.trim()}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {icon && iconPosition === 'start' ? (
        <span className="button__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{loading ? 'Please wait...' : children}</span>
      {icon && iconPosition === 'end' ? (
        <span className="button__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
    </button>
  );
}
