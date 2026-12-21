import { forwardRef } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { durations, motionTransition, variants } from './animationConfig';
import { useAppReducedMotion } from './useAppReducedMotion';

export const PresenceSurface = forwardRef(function PresenceSurface(
  { as = 'div', variant = 'fade', duration = durations.content, style, children, ...props },
  ref,
) {
  const isPresent = useIsPresent();
  const reduced = useAppReducedMotion();
  const Component = motion[as];

  return (
    <Component
      {...props}
      ref={ref}
      aria-hidden={!isPresent || undefined}
      inert={!isPresent || undefined}
      style={{ ...style, pointerEvents: isPresent ? style?.pointerEvents : 'none' }}
      variants={variants[variant]}
      initial={reduced ? false : 'hidden'}
      animate="visible"
      exit="hidden"
      transition={motionTransition(duration, reduced)}
    >
      {children}
    </Component>
  );
});
