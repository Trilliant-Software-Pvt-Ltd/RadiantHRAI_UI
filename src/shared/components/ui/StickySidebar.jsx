import './sticky-sidebar.css';

export function StickySidebar({
  as: Component = 'aside',
  children,
  breakpoint = 760,
  constrainToContent = true,
  ...props
}) {
  return (
    <div
      className={`sticky-sidebar${constrainToContent ? '' : ' sticky-sidebar--unconstrained'}`}
      data-breakpoint={breakpoint}
    >
      <Component {...props}>{children}</Component>
    </div>
  );
}
