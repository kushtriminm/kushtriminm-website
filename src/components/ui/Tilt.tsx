"use client";

import type { PointerEvent, ReactNode } from "react";
import { useRef } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

type Props = {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: "div" | "article";
  onClick?: () => void; // makes the whole card clickable
  // How far the card leans, in degrees.
  max?: number;
};

const spring = { stiffness: 220, damping: 22, mass: 0.4 };

// A card that leans toward the mouse and catches a soft light.
// Only reacts to a real mouse (not touch) and stays still for people who turned animations off.
export default function Tilt({ children, className = "", id, as = "div", max = 7, onClick }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(y, [0, 1], [max, -max]), spring);
  const rotateY = useSpring(useTransform(x, [0, 1], [-max, max]), spring);
  const gx = useTransform(x, [0, 1], ["0%", "100%"]);
  const gy = useTransform(y, [0, 1], ["0%", "100%"]);
  const glare = useMotionTemplate`radial-gradient(260px circle at ${gx} ${gy}, rgba(255,255,255,0.10), transparent 65%)`;

  const Comp = as === "article" ? motion.article : motion.div;

  if (reduce) {
    const Plain = as;
    return (
      <Plain id={id} onClick={onClick} className={`relative ${className}`}>
        {children}
      </Plain>
    );
  }

  function onMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - box.left) / box.width);
    y.set((e.clientY - box.top) / box.height);
  }

  function onLeave() {
    x.set(0.5);
    y.set(0.5);
  }

  return (
    <Comp
      id={id}
      onClick={onClick}
      ref={ref as never}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 900,
        // The lean is driven by a spring, so it must not also be eased by a CSS transition.
        transitionProperty: "box-shadow, border-color, background-color, opacity, translate",
      }}
      className={`group/tilt relative will-change-transform ${className}`}
    >
      {children}
      <motion.span
        aria-hidden="true"
        style={{ background: glare }}
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100"
      />
    </Comp>
  );
}
