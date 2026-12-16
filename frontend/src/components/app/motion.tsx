import { animate, motion, useSpring, type HTMLMotionProps, type Variants } from "framer-motion";
import { useEffect, useRef } from "react";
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

/**
 * CountUp: rolls a figure such as "4", "₹1,20,000" or "₹2.5L" up from zero once, keeping its
 * prefix, suffix, decimals and grouping. Shows the final text at once under reduced motion.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const m = value.match(/^(\D*?)(-?[\d,]*\.?\d+)(.*)$/);
  const ref = useRef<HTMLSpanElement>(null);
  const target = m ? parseFloat(m[2].replace(/,/g, "")) : NaN;
  const decimals = m && m[2].includes(".") ? m[2].split(".")[1].length : 0;
  const grouped = !!m && m[2].includes(",");
  useEffect(() => {
    const el = ref.current;
    if (!el || !m || !Number.isFinite(target)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = value;
      return;
    }
    const fmt = (n: number) =>
      m[1] +
      (grouped
        ? n.toLocaleString("en-IN", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })
        : n.toFixed(decimals)) +
      m[3];
    const controls = animate(0, target, {
      duration: Math.min(1.6, 0.7 + Math.log10(Math.abs(target) + 1) * 0.25),
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (n) => (el.textContent = fmt(n)),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  // The final value is in the markup, so screen readers and no-JS renders read the real figure.
  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}
