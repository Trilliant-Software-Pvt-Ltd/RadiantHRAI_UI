const VARIANTS = {
  display: 'h1',
  heading: 'h2',
  subheading: 'h3',
  title: 'h4',
  body: 'p',
  label: 'span',
  caption: 'small',
  caps: 'span',
};

export function Typography({ as, variant = 'body', className = '', children, ...props }) {
  const Component = as || VARIANTS[variant] || VARIANTS.body;

  return (
    <Component
      className={`typography typography--${VARIANTS[variant] ? variant : 'body'} ${className}`.trim()}
      {...props}
    >
      {children}
    </Component>
  );
}
