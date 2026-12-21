import { useLayoutEffect, useRef } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { durations, motionTransition } from './animationConfig';
import { useAppReducedMotion } from './useAppReducedMotion';

export function PageTransition({ pageKey, children, ...props }) {
  const controls = useAnimationControls();
  const previousKey = useRef(pageKey);
  const reduced = useAppReducedMotion();

  useLayoutEffect(() => {
    if (previousKey.current !== pageKey) {
      previousKey.current = pageKey;
      controls.stop();
      if (reduced) {
        controls.set({ opacity: 1 });
      } else {
        controls.set({ opacity: 0.15 });
        controls.start({ opacity: 1, transition: motionTransition(durations.page, false) });
      }
    } else if (reduced) {
      controls.stop();
      controls.set({ opacity: 1 });
    }
  }, [controls, pageKey, reduced]);

  return (
    <motion.main {...props} initial={false} animate={controls}>
      {children}
    </motion.main>
  );
}
