import { motion, type HTMLMotionProps, type Variants } from "framer-motion";
import { EASE_OUT, itemVariants } from "./motion-presets";
import { cn } from "@/lib/utils";

/*
  Shared motion for PulseCRM. Short and quiet: entrances 240-320ms on one ease-out curve,
  hovers 150-180ms, nothing loops. <MotionConfig reducedMotion="user"> in the root turns
  movement off for people who ask their system for less motion (opacity still fades).
*/

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.03 } },
};

/** A group whose <StaggerItem> children enter one after another, once. */
export function Stagger({ className, ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className={className}
      {...props}
    />
  );
}

export function StaggerItem({ className, ...props }: HTMLMotionProps<"div">) {
  return <motion.div variants={itemVariants} className={cn("min-w-0", className)} {...props} />;
}

/** Each page fades up a few pixels when it opens. */
export function PageTransition({ children, id }: { children: React.ReactNode; id: string }) {
  return (
    <motion.div
      key={id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}
