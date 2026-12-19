import React, { useEffect } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';

import porchClosed from '../assets/oggy/porch-closed.jpg';
import porchOpen from '../assets/oggy/porch-open.jpg';
import livingRoom from '../assets/oggy/living-room.jpg';
import kitchen from '../assets/oggy/kitchen.jpg';
import hallway from '../assets/oggy/hallway.jpg';
import phoneCorner from '../assets/oggy/phone-corner.jpg';

const SCENES = {
  porch_closed: { src: porchClosed, alt: "Oggy's lavender cartoon house front porch with closed door and red doorbell" },
  porch_open: { src: porchOpen, alt: 'Oggy waving warmly from his open front doorway' },
  living: { src: livingRoom, alt: "Oggy's cartoon living room with mustard sofa, retro CRT TV, and Oggy holding a remote" },
  kitchen: { src: kitchen, alt: "Oggy's cartoon kitchen with giant open fridge and Joey, Marky, and Dee Dee on the counter" },
  hallway: { src: hallway, alt: "Oggy's whimsical lavender hallway with framed portraits and red-carpeted staircase" },
  phone: { src: phoneCorner, alt: "Oggy's sunlit purple nook with his bright red retro rotary telephone" },
};

const SPARKLES = [
  { x: '18%', y: '22%', d: 0 },
  { x: '76%', y: '18%', d: 1.2 },
  { x: '42%', y: '28%', d: 2.1 },
  { x: '62%', y: '72%', d: 0.7 },
  { x: '84%', y: '58%', d: 1.8 },
];

/**
 * Interactive 2.5D Point-and-Click Cartoon Adventure Stage.
 * Renders the active hand-drawn Oggy scene inside a locked 16:9 cover frame so every
 * interactive hotspot (doorbell, TV, couch, fridge, Joey/Marky/Dee Dee, portraits,
 * staircase, red rotary phone, window, and Oggy's nose!) stays pixel-aligned at every resolution.
 */
export default function OggyStage({
  room = 'porch',
  doorOpen = false,
  introDone = true,
  hotspots = [],
  bursts = [],
  shakeKey = 0,
  zoomTarget = null, // { x: '49%', y: '48%' } when walking/zooming into TV, Fridge, Portraits, or Phone
}) {
  const reduce = useReducedMotion();

  // Preload all 6 cartoon scenes for instant room transitions
  useEffect(() => {
    Object.values(SCENES).forEach(({ src }) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Smooth FPV mouse parallax
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 90, damping: 22 });
  const sy = useSpring(my, { stiffness: 90, damping: 22 });

  const shiftX = useTransform(sx, [-0.5, 0.5], [18, -18]);
  const shiftY = useTransform(sy, [-0.5, 0.5], [12, -12]);
  const rotY = useTransform(sx, [-0.5, 0.5], [-2.2, 2.2]);
  const rotX = useTransform(sy, [-0.5, 0.5], [1.6, -1.6]);

  useEffect(() => {
    if (reduce) return undefined;
    const onMove = (e) => {
      mx.set(e.clientX / (window.innerWidth || 1) - 0.5);
      my.set(e.clientY / (window.innerHeight || 1) - 0.5);
    };
    const onLeave = () => {
      mx.set(0);
      my.set(0);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, [mx, my, reduce]);

  const sceneKey = room === 'porch' ? (doorOpen ? 'porch_open' : 'porch_closed') : room;
  const active = SCENES[sceneKey] || SCENES.porch_closed;

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden bg-[#161420]"
      style={{ perspective: 1200 }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={sceneKey}
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.14 }}
          animate={{ opacity: 1, scale: 1.05 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.24 }}
          transition={{ duration: 0.5, ease: [0.65, 0, 0.35, 1] }}
          className="absolute inset-0"
        >
          {/* Subtle screen-shake wrapper for comic impact (doorbell, honk, roach swat) */}
          <motion.div
            key={`shake-${shakeKey}`}
            initial={shakeKey > 0 && !reduce ? { x: -5, y: 3 } : false}
            animate={{ x: 0, y: 0 }}
            transition={{ type: 'spring', stiffness: 600, damping: 14 }}
            className="h-full w-full"
          >
            <motion.div
              style={
                reduce
                  ? undefined
                  : {
                      x: zoomTarget ? 0 : shiftX,
                      y: zoomTarget ? 0 : shiftY,
                      rotateX: zoomTarget ? 0 : rotX,
                      rotateY: zoomTarget ? 0 : rotY,
                      transformOrigin: zoomTarget ? `${zoomTarget.x} ${zoomTarget.y}` : '50% 50%',
                    }
              }
              animate={
                zoomTarget && !reduce
                  ? { scale: 2.35 }
                  : { scale: 1 }
              }
              transition={{ duration: 0.48, ease: [0.65, 0, 0.35, 1] }}
              className="relative h-full w-full will-change-transform"
            >
              {/* Locked 16:9 cover frame so hotspots stay pixel-exact over painted objects */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{
                  width: 'max(100vw, calc(100vh * 16 / 9))',
                  height: 'max(100vh, calc(100vw * 9 / 16))',
                }}
              >
                <img
                  src={active.src}
                  alt={active.alt}
                  className="h-full w-full object-fill select-none"
                  draggable={false}
                />

                {/* Subtle ambient cartoon sparkles so the scene feels alive */}
                {!reduce &&
                  SPARKLES.map((sp, i) => (
                    <motion.span
                      key={i}
                      aria-hidden="true"
                      style={{ left: sp.x, top: sp.y }}
                      animate={{ opacity: [0.15, 0.75, 0.15], scale: [0.7, 1.25, 0.7] }}
                      transition={{ duration: 3.4, delay: sp.d, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute h-2 w-2 rounded-full bg-white/80 blur-[0.5px]"
                    />
                  ))}

                {/* Interactive Room Hotspots (hidden while zoomed inside an object) */}
                {introDone &&
                  !zoomTarget &&
                  hotspots.map((spot) => (
                    <div
                      key={spot.id}
                      className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                      style={{ left: spot.x, top: spot.y }}
                    >
                      <button
                        type="button"
                        onClick={() => spot.onClick()}
                        aria-label={spot.label}
                        title={spot.label}
                        className={`group relative flex cursor-pointer items-center justify-center rounded-full focus-visible:outline-none ${
                          spot.size === 'lg'
                            ? 'h-20 w-20'
                            : spot.size === 'sm'
                              ? 'h-10 w-10'
                              : 'h-14 w-14'
                        }`}
                      >
                        {!spot.subtle && (
                          <span
                            className="absolute inset-0 animate-ping rounded-full opacity-55"
                            style={{ backgroundColor: spot.color || '#ffd166' }}
                          />
                        )}
                        <span
                          className={`relative rounded-full border-[3px] transition-transform duration-150 group-hover:scale-115 ${
                            spot.subtle
                              ? 'h-7 w-7 border-transparent bg-transparent group-hover:border-white/80 group-hover:bg-white/20'
                              : spot.size === 'lg'
                                ? 'h-14 w-14 border-[#161420]'
                                : 'h-10 w-10 border-[#161420]'
                          }`}
                          style={
                            spot.subtle
                              ? undefined
                              : {
                                  backgroundColor: (spot.color || '#ffd166') + '55',
                                  boxShadow: '0 0 0 2px #fff',
                                }
                          }
                        />

                        {/* Always-visible primary callout OR hover tooltip */}
                        <span
                          className={`comic-btn pointer-events-none absolute bottom-full mb-2 whitespace-nowrap rounded-xl px-3 py-1 font-cartoon text-xs font-bold text-[#161420] transition-all duration-150 ${
                            spot.alwaysShowLabel
                              ? 'animate-float-bounce opacity-100'
                              : 'translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'
                          }`}
                          style={{ backgroundColor: spot.color || '#ffd166' }}
                        >
                          {spot.label}
                        </span>
                      </button>
                    </div>
                  ))}

                {/* Floating Comic Pop-Up Bursts ("DING-DONG!", "HONK!", "CAUGHT JOEY!") */}
                <AnimatePresence>
                  {bursts.map((b) => (
                    <motion.div
                      key={b.id}
                      initial={{ opacity: 0, scale: 0.5, y: 0, rotate: -6 }}
                      animate={{ opacity: 1, scale: 1.08, y: -42, rotate: b.rotate || 4 }}
                      exit={{ opacity: 0, scale: 0.9, y: -74 }}
                      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                      style={{ left: b.x, top: b.y, backgroundColor: b.color || '#ffd166' }}
                      className="comic-panel pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-2xl px-3.5 py-1.5 font-cartoon text-sm font-bold text-[#161420]"
                    >
                      {b.text}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
