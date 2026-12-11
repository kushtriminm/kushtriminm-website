"use client";

import type { PointerEvent, ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

const spring = { stiffness: 200, damping: 16, mass: 0.3 };

// Pulls its content a little toward the mouse when the mouse is close, and lets it go again
// when the mouse leaves. Only for a real mouse (not touch) and not for people who turned animations off.
// "pull" is how strong the pull is (0.3 = it follows a third of the distance).
export default function Magnetic({
  children,
  pull = 0.35,
  className = "",
}: {
  children: ReactNode;
  pull?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), spring);
  const y = useSpring(useMotionValue(0), spring);

  if (reduce) return <span className={`inline-block ${className}`}>{children}</span>;

  function onMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (box.left + box.width / 2)) * pull);
    y.set((e.clientY - (box.top + box.height / 2)) * pull);
  }

  function onLeave() {
    x.set(0);
    y.set(0);
  }

  // The outer span is a bit larger than the button, so the pull starts before the mouse touches it.
  return (
    <span
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`-m-4 inline-block p-4 ${className}`}
    >
      <motion.span style={{ x, y }} className="inline-block">
        {children}
      </motion.span>
    </span>
  );
}
