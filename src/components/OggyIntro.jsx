import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

/**
 * Brief cartoon title card reveal for "SURAJ CYRIAC" (~1.8s total) that lifts cleanly
 * straight onto Oggy's sunny front porch. Click or press Esc to skip anytime.
 */
export default function OggyIntro({ onComplete }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(reduce ? 'done' : 'show'); // 'show' | 'exit' | 'done'
  const cbRef = useRef(onComplete);
  cbRef.current = onComplete;

  useEffect(() => {
    if (reduce) {
      cbRef.current?.();
      return undefined;
    }
    const exitT = setTimeout(() => setPhase('exit'), 1350);
    const doneT = setTimeout(() => {
      setPhase('done');
      cbRef.current?.();
    }, 2050);

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setPhase('done');
        cbRef.current?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(exitT);
      clearTimeout(doneT);
      window.removeEventListener('keydown', onKey);
    };
  }, [reduce]);

  const skip = () => {
    setPhase('done');
    cbRef.current?.();
  };

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          key="oggy-intro"
          role="presentation"
          onClick={skip}
          initial={{ y: '0%' }}
          animate={phase === 'exit' ? { y: '-100%' } : { y: '0%' }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.68, ease: [0.65, 0, 0.35, 1] }}
          className="fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center border-b-4 border-[#161420] bg-[#161420] px-6 text-center"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3"
          >
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-[#ffd166]">
              Interactive 3D Portfolio
            </p>
            <h1
              className="font-cartoon text-5xl font-bold tracking-tight text-white sm:text-7xl"
              style={{ textShadow: '4px 4px 0 #4ea8de' }}
            >
              SURAJ CYRIAC
            </h1>
            <p className="font-mono text-xs text-white/65">
              Frontend &amp; Full-Stack Developer · 3N Falcon
            </p>
          </motion.div>
          <span className="absolute bottom-6 font-mono text-[11px] uppercase tracking-[0.2em] text-white/40">
            Click or Esc to skip
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
