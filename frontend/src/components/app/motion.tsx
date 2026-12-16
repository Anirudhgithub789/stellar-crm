import { motion, useSpring, type HTMLMotionProps, type Variants } from "framer-motion";
import { SPRING_SOFT, itemVariants } from "./motion-presets";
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
      initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ ...SPRING_SOFT, opacity: { duration: 0.25 }, filter: { duration: 0.25 } }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Magnetic: the child leans toward the pointer on hover and springs back on leave.
 * Mouse only; still under reduced motion.
 */
export function Magnetic({
  children,
  strength = 0.22,
  className,
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const x = useSpring(0, { stiffness: 260, damping: 18, mass: 0.4 });
  const y = useSpring(0, { stiffness: 260, damping: 18, mass: 0.4 });
  return (
    <motion.span
      className={cn("inline-flex", className)}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (
          e.pointerType !== "mouse" ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}
