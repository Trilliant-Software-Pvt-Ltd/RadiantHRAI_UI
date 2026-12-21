export const durations = Object.freeze({
  button: 0.15,
  content: 0.2,
  page: 0.25,
  collapse: 0.25,
  overlay: 1,
});

export const easing = [0.22, 1, 0.36, 1];

export const variants = {
  fade: {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  },
  menu: {
    hidden: { opacity: 0, y: -6 },
    visible: { opacity: 1, y: 0 },
  },
  drawer: {
    hidden: { x: '100%' },
    visible: { x: 0 },
  },
  modal: {
    hidden: { opacity: 0, scale: 0.98 },
    visible: { opacity: 1, scale: 1 },
  },
  collapse: {
    hidden: { opacity: 0, height: 0 },
    visible: { opacity: 1, height: 'auto' },
  },
};

export const motionTransition = (duration, reduced) => ({
  duration: reduced ? 0 : duration,
  ease: easing,
});
