import type { Variants } from "framer-motion";

/** Springs: a quick settle with a touch of overshoot, used for page, modal and indicator motion. */
export const SPRING = { type: "spring", stiffness: 320, damping: 30, mass: 0.8 } as const;
export const SPRING_SOFT = { type: "spring", stiffness: 200, damping: 26, mass: 0.9 } as const;

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { ...SPRING_SOFT, opacity: { duration: 0.3 } } },
};
