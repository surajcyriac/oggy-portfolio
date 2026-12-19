import React, { useRef, useState, useEffect } from "react";
import Lenis from "lenis";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useInView,
  useReducedMotion,
} from "framer-motion";

const EASE_SWISS = [0.65, 0, 0.35, 1];

/**
 * Weighted inertia smooth scroll powered by Lenis.
 * Automatically disabled when the user prefers reduced motion.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return undefined;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    let rafId = 0;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const onAnchorClick = (e) => {
      const link = e.target.closest?.('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute("href");
      if (!hash || hash === "#") return;
      const target = document.querySelector(hash);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -56 });
    };
    document.addEventListener("click", onAnchorClick);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);
}

/**
 * Scroll Reveal: editorial clip-path mask that slides typography cleanly into view.
 */
export function MaskReveal({
  children,
  delay = 0,
  immediate = false,
  className = "",
}) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.1 });
  const show = reduce || immediate || inView;

  return (
    <span ref={ref} className={`block overflow-hidden ${className}`}>
      <motion.span
        className="block"
        initial={reduce ? false : { y: "108%", opacity: 0.2 }}
        animate={show ? { y: "0%", opacity: 1 } : { y: "108%", opacity: 0.2 }}
        transition={{ duration: 0.85, delay, ease: EASE_SWISS }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Scroll Reveal: restrained staggered block reveal (transform + opacity only).
 */
export function RevealBlock({ children, delay = 0, y = 22, className = "" }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.72, delay, ease: EASE_SWISS }}
    >
      {children}
    </motion.div>
  );
}

/**
 * 3D World Emergence:
 * Items physically emerge forward out of deep Z-space inside the 3D corridor as you scroll,
 * un-banking from perspective tilt (`left` | `right` | `center`) and gliding past the camera.
 */
export function WorldEmerge({ children, side = "center", className = "" }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 24,
    mass: 0.35,
  });

  // Emerge from deep inside the 3D corridor (0.72 -> 1.0 -> 1.06 passing camera)
  const scale = useTransform(smooth, [0, 0.32, 0.72, 1], [0.74, 1, 1, 1.06]);
  const opacity = useTransform(smooth, [0, 0.22, 0.8, 1], [0, 1, 1, 0.18]);
  const rotateX = useTransform(smooth, [0, 0.32, 0.75, 1], [12, 0, 0, -6]);
  const startY = side === "left" ? 14 : side === "right" ? -14 : 0;
  const endY = side === "left" ? -6 : side === "right" ? 6 : 0;
  const rotateY = useTransform(
    smooth,
    [0, 0.32, 0.75, 1],
    [startY, 0, 0, endY],
  );
  const shiftX = useTransform(
    smooth,
    [0, 0.32, 0.75, 1],
    side === "left"
      ? [-48, 0, 0, -24]
      : side === "right"
        ? [48, 0, 0, 24]
        : [0, 0, 0, 0],
  );

  return (
    <div
      ref={ref}
      className={`relative ${className}`}
      style={{ perspective: 1300 }}
    >
      <motion.div
        style={
          reduce
            ? undefined
            : {
                scale,
                opacity,
                rotateX,
                rotateY,
                x: shiftX,
                transformStyle: "preserve-3d",
              }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Animated tabular numeral count-up on scroll into view.
 */
export function CountUp({ to, suffix = "" }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [val, setVal] = useState(reduce ? to : 0);

  useEffect(() => {
    if (!inView || reduce) {
      setVal(to);
      return undefined;
    }
    const duration = 900;
    const start = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(eased * to));
      if (p < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, to, reduce]);

  return (
    <span ref={ref} className="tabular">
      {val}
      {suffix}
    </span>
  );
}

/**
 * Parallax Scrolling: shifts content along Y (or X) relative to scroll progress.
 */
export function ParallaxLayer({
  children,
  offset = 44,
  axis = "y",
  className = "",
}) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 130,
    damping: 28,
    mass: 0.25,
  });
  const delta = useTransform(smooth, [0, 1], [offset, -offset]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <motion.div
        style={reduce ? undefined : axis === "x" ? { x: delta } : { y: delta }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Depth Scroll Section synced with the 3D corridor's directional turns (`left` | `right` | `center`).
 * Section emerges forward from deep Z-space and banks subtly into the corridor turn.
 */
export function DepthSection({
  children,
  id,
  turn = "center",
  className = "",
}) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.32,
  });
  const scale = useTransform(smooth, [0, 0.16, 0.88, 1], [0.88, 1, 1, 0.96]);
  const opacity = useTransform(smooth, [0, 0.14, 0.92, 1], [0.2, 1, 1, 0.55]);
  const entryRotY = turn === "right" ? -7 : turn === "left" ? 7 : 0;
  const rotateY = useTransform(
    smooth,
    [0, 0.18, 0.85, 1],
    [entryRotY, 0, 0, -entryRotY * 0.4],
  );

  return (
    <section
      id={id}
      ref={ref}
      className={`relative scroll-mt-14 ${className}`}
      style={{ perspective: 1500 }}
    >
      <motion.div
        style={
          reduce
            ? undefined
            : { scale, opacity, rotateY, transformOrigin: "50% 20%" }
        }
      >
        {children}
      </motion.div>
    </section>
  );
}

/**
 * Depth Scroll Stack Card: pins cleanly as the next card glides over it while
 * receding slightly in scale for tactile Z-axis hierarchy.
 */
export function DepthStackCard({ children, index, total, className = "" }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start center", "end start"],
  });

  const targetScale = 1 - (total - index - 1) * 0.022;
  const scale = useTransform(scrollYProgress, [0, 1], [1, targetScale]);
  const topOffset = 80 + index * 18;

  return (
    <div
      ref={ref}
      className="sticky"
      style={{ top: `${topOffset}px`, zIndex: index + 1 }}
    >
      <motion.div
        style={reduce ? undefined : { scale, transformOrigin: "top center" }}
        className={className}
      >
        {children}
      </motion.div>
    </div>
  );
}
