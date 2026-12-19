import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

// Velvety editorial ease-in-out curve
const EASE_IN_OUT = [0.65, 0, 0.35, 1];

/**
 * Slower, smooth ease-in-out Swiss Monochrome Intro Sequence:
 * 1. Pure pitch-black canvas (#050505)
 * 2. Deliberate ease-in-out name reveal ("Suraj Cyriac Jes") + tabular 000% -> 100% counter
 * 3. Smooth ease-in-out curtain lift handing off directly into the live 3D world & Hero cascade
 *
 * Interruptible via click or Escape; automatically skipped under prefers-reduced-motion.
 */
export default function PageIntro({ onRevealStart, onComplete }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(reduce ? 'done' : 'name'); // 'name' | 'exit' | 'done'
  const [count, setCount] = useState(0);
  const cbRef = useRef({ onRevealStart, onComplete });
  cbRef.current = { onRevealStart, onComplete };

  useEffect(() => {
    if (reduce) {
      cbRef.current.onRevealStart?.();
      cbRef.current.onComplete?.();
    }
  }, [reduce]);

  // Smooth ease-in-out tabular counter (000% -> 100% over ~1.7s)
  useEffect(() => {
    if (reduce || phase !== 'name') return undefined;
    const delayMs = 260;
    const duration = 1650;
    const start = performance.now() + delayMs;
    let rafId = 0;

    const easeInOutCubic = (x) =>
      x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    const tick = (now) => {
      if (now >= start) {
        const p = Math.min(1, (now - start) / duration);
        setCount(Math.round(easeInOutCubic(p) * 100));
        if (p >= 1) return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    // Hold briefly after hitting 100% so the name breathes before the shutter lifts
    const exitTimer = setTimeout(() => {
      setPhase('exit');
      cbRef.current.onRevealStart?.();
    }, 2250);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(exitTimer);
    };
  }, [reduce, phase]);

  // Unmount cleanly once the ease-in-out shutter finishes lifting
  useEffect(() => {
    if (phase !== 'exit') return undefined;
    const doneTimer = setTimeout(() => {
      setPhase('done');
      cbRef.current.onComplete?.();
    }, 1350);
    return () => clearTimeout(doneTimer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'done') return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setPhase('done');
        cbRef.current.onRevealStart?.();
        cbRef.current.onComplete?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  const skip = () => {
    setPhase('done');
    cbRef.current.onRevealStart?.();
    cbRef.current.onComplete?.();
  };

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          key="swiss-intro-curtain"
          role="presentation"
          onClick={skip}
          initial={{ y: '0%' }}
          animate={phase === 'exit' ? { y: '-100%' } : { y: '0%' }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.3, ease: EASE_IN_OUT }}
          className="fixed inset-0 z-[100] flex cursor-pointer flex-col justify-between border-b border-white/20 bg-[#050505] px-5 py-8 md:px-12 md:py-10"
        >
          {/* Top hairline metadata */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={phase === 'exit' ? { opacity: 0 } : { opacity: 1 }}
            transition={{ duration: 0.7, delay: phase === 'exit' ? 0 : 0.25, ease: EASE_IN_OUT }}
            className="mx-auto flex w-full max-w-[var(--container-max)] items-center justify-between font-mono text-xs text-[var(--ink-muted)] tabular"
          >
            <span>INDEX 00 / 2026</span>
            <span className="text-[var(--ink-primary)]">
              {String(count).padStart(3, '0')}%
            </span>
          </motion.div>

          {/* Center Name Reveal */}
          <div className="mx-auto w-full max-w-[var(--container-max)]">
            <div className="overflow-hidden">
              <motion.p
                initial={{ y: '112%', opacity: 0 }}
                animate={
                  phase === 'exit'
                    ? { y: '-115%', opacity: 0 }
                    : { y: '0%', opacity: 1 }
                }
                transition={{
                  duration: phase === 'exit' ? 0.75 : 1.15,
                  delay: phase === 'exit' ? 0 : 0.28,
                  ease: EASE_IN_OUT,
                }}
                className="font-display text-[clamp(2.2rem,7.2vw,6.4rem)] font-bold uppercase leading-[0.95] tracking-[-0.04em] text-[var(--ink-primary)]"
              >
                Suraj Cyriac Jes
              </motion.p>
            </div>

            {/* Expanding Swiss hairline */}
            <motion.div
              initial={{ scaleX: 0, opacity: 0.4 }}
              animate={phase === 'exit' ? { scaleX: 0, opacity: 0 } : { scaleX: 1, opacity: 1 }}
              transition={{
                duration: phase === 'exit' ? 0.65 : 1.2,
                delay: phase === 'exit' ? 0 : 0.45,
                ease: EASE_IN_OUT,
              }}
              style={{ transformOrigin: '0% 50%' }}
              className="mt-4 h-[1px] w-full bg-white/25"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 overflow-hidden font-mono text-xs text-[var(--ink-muted)]">
              <motion.span
                initial={{ y: '120%', opacity: 0 }}
                animate={
                  phase === 'exit'
                    ? { y: '-120%', opacity: 0 }
                    : { y: '0%', opacity: 1 }
                }
                transition={{
                  duration: phase === 'exit' ? 0.6 : 0.95,
                  delay: phase === 'exit' ? 0 : 0.65,
                  ease: EASE_IN_OUT,
                }}
              >
                Frontend &amp; Full-Stack Developer
              </motion.span>
              <motion.span
                initial={{ y: '120%', opacity: 0 }}
                animate={
                  phase === 'exit'
                    ? { y: '-120%', opacity: 0 }
                    : { y: '0%', opacity: 1 }
                }
                transition={{
                  duration: phase === 'exit' ? 0.6 : 0.95,
                  delay: phase === 'exit' ? 0 : 0.78,
                  ease: EASE_IN_OUT,
                }}
                className="text-[var(--ink-subtle)]"
              >
                3N Falcon · Dubai / India
              </motion.span>
            </div>
          </div>

          {/* Bottom subtle skip hint */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={phase === 'exit' ? { opacity: 0 } : { opacity: 1 }}
            transition={{ duration: 0.7, delay: phase === 'exit' ? 0 : 0.5, ease: EASE_IN_OUT }}
            className="mx-auto flex w-full max-w-[var(--container-max)] items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-subtle)]"
          >
            <span>9.59°N · 76.52°E</span>
            <span>Click or Esc to skip</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
