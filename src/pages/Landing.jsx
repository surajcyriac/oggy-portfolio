import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Volume2,
  VolumeX,
  ArrowRight,
  Download,
  Tv,
  Refrigerator,
  Frame,
  PhoneCall,
  Home,
  Trophy,
  Bug,
} from 'lucide-react';

import resumePdf from '../assets/resume/suraj_cyriac.pdf';
import OggyStage from '../components/OggyStage';
import OggyIntro from '../components/OggyIntro';
import {
  RetroTvView,
  FridgeInteriorView,
  HallwayPortraitsView,
  RotaryPhoneView,
} from '../components/DiegeticViews';
import {
  playDoorbell,
  playDoorOpen,
  playPop,
  playHonk,
  playRoachChirp,
  playPhoneRing,
  playBlip,
  playSuccessChime,
} from '../utils/cartoonAudio';

/* ---------------------------------- DATA ---------------------------------- */

const ROOMS = [
  { id: 'porch', label: 'Porch', icon: Home },
  { id: 'living', label: 'Living Room', icon: Tv },
  { id: 'kitchen', label: 'Kitchen', icon: Refrigerator },
  { id: 'hallway', label: 'Hallway', icon: Frame },
  { id: 'phone', label: 'Contact', icon: PhoneCall },
];

const ZOOM_TARGETS = {
  living: { x: '49%', y: '48%' },
  kitchen: { x: '36%', y: '48%' },
  hallway: { x: '24%', y: '34%' },
  phone: { x: '35%', y: '61%' },
};

const ROOM_DIALOGUES = {
  doorstep1: {
    mood: 'Waving at the door',
    text: "Meow-hey! Welcome to Suraj Cyriac Jes's interactive house! He's currently a Frontend Developer at 3N Falcon — the sole developer in the India office building internal apps for the Falcon Group's Dubai operations.",
  },
  doorstep2: {
    mood: 'Inviting you inside',
    text: "Click objects inside each room to walk right up to them — watch Suraj's projects on my Retro TV, look inside my Giant Fridge for his Tech Stack, inspect the Hallway Portraits, and ring my Red Phone!",
  },
  living: {
    mood: 'Holding the TV remote',
    text: "Welcome to my Living Room! Click my Retro CRT TV to walk up and watch Suraj's Selected Works & Catalyst PSC case study right on the screen!",
  },
  kitchen: {
    mood: 'Guarding the giant fridge',
    text: "Agh! Joey, Marky, and Dee Dee are raiding the kitchen! Click the glowing Fridge to look inside at Suraj's Tech Stack, and click all 3 cockroaches to chase them off!",
  },
  hallway: {
    mood: 'Pointing at the portraits',
    text: "Here's my famous Hallway! Click the Framed Portraits on the left wall to walk up and inspect Suraj's Career Timeline inside each frame — just don't climb the stairs!",
  },
  phone: {
    mood: 'Beside the red rotary phone',
    text: "Want to reach Suraj? Click my bright Red Rotary Telephone to walk over to the notepad, send a message, or grab his Resume PDF!",
  },
};

/* ------------------------- TYPEWRITER SPEECH HOOK ------------------------- */

function useTypewriter(fullText, muted) {
  const [shown, setShown] = useState(fullText || '');

  useEffect(() => {
    if (!fullText) {
      setShown('');
      return undefined;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setShown(fullText);
      return undefined;
    }

    setShown('');
    let i = 0;
    const id = setInterval(() => {
      i += 2;
      if (i >= fullText.length) {
        setShown(fullText);
        clearInterval(id);
      } else {
        setShown(fullText.slice(0, i));
        if (i % 6 === 0) playBlip(muted);
      }
    }, 18);

    return () => clearInterval(id);
  }, [fullText, muted]);

  return { shown, finish: () => setShown(fullText || '') };
}

/* ----------------------------------- APP ----------------------------------- */

export default function App() {
  const [introDone, setIntroDone] = useState(false);
  const [room, setRoom] = useState('porch');
  const [doorOpen, setDoorOpen] = useState(false);
  const [doorstepStep, setDoorstepStep] = useState(0); // 0 = closed, 1 = convo 1, 2 = convo 2
  const [inspecting, setInspecting] = useState(null); // null | 'living' | 'kitchen' | 'hallway' | 'phone'
  const [customDialogue, setCustomDialogue] = useState(null);
  const [muted, setMuted] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [bursts, setBursts] = useState([]);
  const [discovered, setDiscovered] = useState(() => new Set());
  const [caughtRoaches, setCaughtRoaches] = useState(() => new Set());
  const burstId = useRef(1);

  useEffect(() => {
    document.title = "Suraj Cyriac Jes — Oggy's House Interactive Adventure";
  }, []);

  const spawnBurst = useCallback((text, x, y, color = '#ffd166') => {
    const id = burstId.current++;
    const rotate = (Math.random() - 0.5) * 14;
    setBursts((prev) => [...prev, { id, text, x, y, color, rotate }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 820);
  }, []);

  const markDiscovered = useCallback(
    (key) => {
      setDiscovered((prev) => {
        if (prev.has(key)) return prev;
        const next = new Set(prev);
        next.add(key);
        if (next.size === 5) playSuccessChime(muted);
        return next;
      });
    },
    [muted]
  );

  const handleRingDoorbell = useCallback(() => {
    if (doorOpen) return;
    playDoorbell(muted);
    setShakeKey((k) => k + 1);
    spawnBurst('DING-DONG!', '68.6%', '44%', '#ffd166');
    markDiscovered('doorbell');
    setTimeout(() => {
      playDoorOpen(muted);
      setDoorOpen(true);
      setDoorstepStep(1);
      setCustomDialogue(null);
    }, 420);
  }, [doorOpen, muted, spawnBurst, markDiscovered]);

  const honkOggyNose = useCallback(
    (x, y) => {
      playHonk(muted);
      setShakeKey((k) => k + 1);
      spawnBurst('HONK!', x, y, '#ff6b6b');
      setCustomDialogue({
        mood: 'Blushing red nose!',
        text: "Hey!! Careful with the nose — that's a classic cartoon squeaker! Now click an object in the room to walk over and inspect it!",
      });
    },
    [muted, spawnBurst]
  );

  const catchRoach = useCallback(
    (name, x, y, color) => {
      playRoachChirp(muted);
      setShakeKey((k) => k + 1);
      setCaughtRoaches((prev) => {
        const already = prev.has(name);
        const next = new Set(prev);
        next.add(name);
        if (!already && next.size === 3) {
          playSuccessChime(muted);
          spawnBurst('ALL 3 CAUGHT! +300 XP', x, y, '#06d6a0');
          setCustomDialogue({
            mood: 'Victory dance!',
            text: "WOOHOO! You chased off Joey, Marky, AND Dee Dee! The giant fridge is safe — click it to look inside at Suraj's Tech Stack!",
          });
        } else {
          spawnBurst(`GOT ${name.toUpperCase()}!`, x, y, color);
          setCustomDialogue({
            mood: 'Cockroach alert!',
            text: `${name} ran behind the toaster! (${next.size}/3 cockroaches caught — click the fridge to look inside!)`,
          });
        }
        return next;
      });
    },
    [muted, spawnBurst]
  );

  const goRoom = useCallback(
    (targetRoom) => {
      playPop(muted);
      setCustomDialogue(null);
      setInspecting(null);
      if (targetRoom === 'porch') {
        setRoom('porch');
        if (doorOpen && doorstepStep === 0) setDoorstepStep(1);
        return;
      }
      setDoorOpen(true);
      setDoorstepStep(2);
      setRoom(targetRoom);
      if (targetRoom === 'kitchen') {
        setTimeout(() => playRoachChirp(muted), 360);
      }
    },
    [muted, doorOpen, doorstepStep]
  );

  const enterInspect = useCallback(
    (target, burstText, bx, by, burstColor) => {
      if (target === 'phone') {
        playPhoneRing(muted);
        setShakeKey((k) => k + 1);
      } else {
        playPop(muted);
      }
      if (burstText) spawnBurst(burstText, bx, by, burstColor);
      markDiscovered(target);
      setInspecting(target);
    },
    [muted, spawnBurst, markDiscovered]
  );

  const stepBack = useCallback(() => {
    playPop(muted);
    setInspecting(null);
  }, [muted]);

  // Exact interactive hotspots aligned to each room's painted props
  const getHotspots = () => {
    if (room === 'porch' && !doorOpen) {
      return [
        {
          id: 'doorbell',
          x: '68.6%',
          y: '49%',
          label: 'Ring the Doorbell!',
          color: '#ffd166',
          size: 'lg',
          alwaysShowLabel: true,
          onClick: handleRingDoorbell,
        },
      ];
    }

    if (room === 'porch' && doorOpen) {
      return [
        {
          id: 'oggy-nose-porch',
          x: '55.2%',
          y: '52.5%',
          label: "Boop Oggy's Nose!",
          subtle: true,
          size: 'sm',
          onClick: () => honkOggyNose('55.2%', '48%'),
        },
      ];
    }

    if (room === 'living') {
      return [
        {
          id: 'crt-tv',
          x: '49%',
          y: '48%',
          label: 'Watch Retro TV (Projects)',
          color: '#ffd166',
          size: 'lg',
          alwaysShowLabel: true,
          onClick: () => enterInspect('living', 'TV ON!', '49%', '42%', '#ffd166'),
        },
        {
          id: 'couch',
          x: '15%',
          y: '62%',
          label: 'Check Yellow Couch',
          color: '#4ea8de',
          onClick: () => {
            playPop(muted);
            spawnBurst('COMFY!', '15%', '56%', '#4ea8de');
            setCustomDialogue({
              mood: 'Relaxing on the sofa',
              text: "Best seat in the house! Click my Retro CRT TV to watch Suraj's projects and Catalyst PSC case study right on screen!",
            });
          },
        },
        {
          id: 'oggy-nose-living',
          x: '33.4%',
          y: '46.2%',
          label: "Boop Oggy's Nose!",
          subtle: true,
          size: 'sm',
          onClick: () => honkOggyNose('33.4%', '42%'),
        },
      ];
    }

    if (room === 'kitchen') {
      return [
        {
          id: 'fridge',
          x: '36%',
          y: '48%',
          label: 'Look Inside Fridge (Skills)',
          color: '#a8e6cf',
          size: 'lg',
          alwaysShowLabel: true,
          onClick: () => enterInspect('kitchen', 'CHILLY STACK!', '36%', '40%', '#a8e6cf'),
        },
        {
          id: 'roach-joey',
          x: '64.5%',
          y: '79%',
          label: caughtRoaches.has('Joey') ? 'Joey (Caught!)' : 'Catch Joey!',
          color: '#ff6b9d',
          size: 'sm',
          onClick: () => catchRoach('Joey', '64.5%', '73%', '#ff6b9d'),
        },
        {
          id: 'roach-marky',
          x: '73.5%',
          y: '71.5%',
          label: caughtRoaches.has('Marky') ? 'Marky (Caught!)' : 'Catch Marky!',
          color: '#06d6a0',
          size: 'sm',
          onClick: () => catchRoach('Marky', '73.5%', '66%', '#06d6a0'),
        },
        {
          id: 'roach-deedee',
          x: '82.5%',
          y: '74%',
          label: caughtRoaches.has('Dee Dee') ? 'Dee Dee (Caught!)' : 'Catch Dee Dee!',
          color: '#ffb703',
          size: 'sm',
          onClick: () => catchRoach('Dee Dee', '82.5%', '68%', '#ffb703'),
        },
        {
          id: 'oggy-nose-kitchen',
          x: '20.5%',
          y: '52%',
          label: "Boop Oggy's Nose!",
          subtle: true,
          size: 'sm',
          onClick: () => honkOggyNose('20.5%', '47%'),
        },
      ];
    }

    if (room === 'hallway') {
      return [
        {
          id: 'portraits',
          x: '24%',
          y: '34%',
          label: 'Inspect Portraits (Experience)',
          color: '#c77dff',
          size: 'lg',
          alwaysShowLabel: true,
          onClick: () => enterInspect('hallway', 'GALLERY WALK!', '24%', '28%', '#c77dff'),
        },
        {
          id: 'stairs',
          x: '60%',
          y: '48%',
          label: 'Climb Red Staircase',
          color: '#ff3b3b',
          onClick: () => {
            playPop(muted);
            spawnBurst('NEVER ENDS!', '60%', '42%', '#ff3b3b');
            setCustomDialogue({
              mood: 'Warning you!',
              text: "Careful! Just like in the show, my staircase goes on forever! Click the Framed Portraits on the left wall to inspect Suraj's career!",
            });
          },
        },
        {
          id: 'oggy-nose-hallway',
          x: '33.5%',
          y: '46%',
          label: "Boop Oggy's Nose!",
          subtle: true,
          size: 'sm',
          onClick: () => honkOggyNose('33.5%', '41%'),
        },
      ];
    }

    if (room === 'phone') {
      return [
        {
          id: 'red-phone',
          x: '35%',
          y: '61%',
          label: 'Use Red Telephone (Contact)',
          color: '#ff3b3b',
          size: 'lg',
          alwaysShowLabel: true,
          onClick: () => enterInspect('phone', 'RING-RING!', '35%', '54%', '#ff3b3b'),
        },
        {
          id: 'window',
          x: '17%',
          y: '38%',
          label: 'Look Out Window',
          color: '#6ec6ff',
          onClick: () => {
            playPop(muted);
            spawnBurst('KERALA ↔ DUBAI', '17%', '32%', '#6ec6ff');
            setCustomDialogue({
              mood: 'Looking outside',
              text: "Sunny skies in Kottayam, Kerala — where Suraj works as the sole developer in 3N Falcon's India office, collaborating daily with Dubai!",
            });
          },
        },
        {
          id: 'oggy-nose-phone',
          x: '61%',
          y: '46%',
          label: "Boop Oggy's Nose!",
          subtle: true,
          size: 'sm',
          onClick: () => honkOggyNose('61%', '41%'),
        },
      ];
    }

    return [];
  };

  const baseKey =
    room === 'porch'
      ? doorstepStep === 1
        ? 'doorstep1'
        : doorstepStep === 2
          ? 'doorstep2'
          : null
      : room;

  const activeDialogue = !inspecting
    ? customDialogue || (baseKey ? ROOM_DIALOGUES[baseKey] : null)
    : null;
  const { shown: typedText, finish: finishTyping } = useTypewriter(activeDialogue?.text, muted);

  const getDialogueActions = () => {
    if (room === 'porch' && doorstepStep === 1) {
      return [
        {
          label: 'Tell me more, Oggy!',
          primary: true,
          onClick: () => {
            playPop(muted);
            setCustomDialogue(null);
            setDoorstepStep(2);
          },
        },
      ];
    }
    if (room === 'porch' && doorstepStep === 2) {
      return [
        {
          label: "Step Inside Oggy's House",
          primary: true,
          onClick: () => goRoom('living'),
        },
      ];
    }
    if (room === 'living') {
      return [
        {
          label: 'Watch TV',
          primary: false,
          onClick: () => enterInspect('living', 'TV ON!', '49%', '42%', '#ffd166'),
        },
        {
          label: 'Go to Kitchen',
          primary: true,
          onClick: () => goRoom('kitchen'),
        },
      ];
    }
    if (room === 'kitchen') {
      return [
        {
          label: 'Look in Fridge',
          primary: false,
          onClick: () => enterInspect('kitchen', 'CHILLY STACK!', '36%', '40%', '#a8e6cf'),
        },
        {
          label: 'Walk to Hallway',
          primary: true,
          onClick: () => goRoom('hallway'),
        },
      ];
    }
    if (room === 'hallway') {
      return [
        {
          label: 'Inspect Portraits',
          primary: false,
          onClick: () => enterInspect('hallway', 'GALLERY WALK!', '24%', '28%', '#c77dff'),
        },
        {
          label: 'Go to Telephone',
          primary: true,
          onClick: () => goRoom('phone'),
        },
      ];
    }
    if (room === 'phone') {
      return [
        {
          label: 'Use Telephone',
          primary: false,
          onClick: () => enterInspect('phone', 'RING-RING!', '35%', '54%', '#ff3b3b'),
        },
        {
          label: 'Back to Porch',
          primary: true,
          onClick: () => {
            playPop(muted);
            setInspecting(null);
            setCustomDialogue(null);
            setRoom('porch');
            setDoorOpen(false);
            setDoorstepStep(0);
          },
        },
      ];
    }
    return [];
  };

  const actions = getDialogueActions();

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none">
      {/* Interactive 2.5D FPV Stage with Smooth Camera Zoom Toward Clicked Objects */}
      <OggyStage
        room={room}
        doorOpen={doorOpen}
        introDone={introDone}
        hotspots={getHotspots()}
        bursts={bursts}
        shakeKey={shakeKey}
        zoomTarget={inspecting ? ZOOM_TARGETS[inspecting] : null}
      />

      {/* Brief Suraj Cyriac Title Card */}
      <OggyIntro onComplete={() => setIntroDone(true)} />

      {/* Top Video-Game HUD Bar */}
      {introDone && (
        <header className="fixed inset-x-0 top-3 z-50 flex justify-center px-3">
          <div className="comic-panel flex flex-wrap items-center gap-1.5 rounded-full bg-[#fff9ec]/95 px-3 py-1.5">
            <span className="px-2 font-cartoon text-sm font-bold text-[#161420]">SCJ</span>

            <nav aria-label="House rooms" className="flex items-center gap-1">
              {ROOMS.map((r) => {
                const Icon = r.icon;
                const active = room === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => goRoom(r.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#161420] px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#4ea8de] text-white'
                        : 'bg-white text-[#161420] hover:bg-[#ffd166]'
                    }`}
                  >
                    <Icon size={12} />
                    <span className="hidden sm:inline">{r.label}</span>
                  </button>
                );
              })}
            </nav>

            <span
              title="Discover all 5 interactive areas across Oggy's house"
              className={`hidden items-center gap-1 rounded-full border-2 border-[#161420] px-2.5 py-1 font-mono text-[11px] font-bold tabular lg:inline-flex ${
                discovered.size >= 5 ? 'bg-[#06d6a0] text-[#161420]' : 'bg-white text-[#161420]'
              }`}
            >
              <Trophy size={12} />
              {discovered.size}/5
            </span>

            {(room === 'kitchen' || caughtRoaches.size > 0) && (
              <span
                title="Cockroaches caught in the kitchen"
                className={`hidden items-center gap-1 rounded-full border-2 border-[#161420] px-2.5 py-1 font-mono text-[11px] font-bold tabular lg:inline-flex ${
                  caughtRoaches.size >= 3 ? 'bg-[#ffd166] text-[#161420]' : 'bg-[#ffd6e0] text-[#161420]'
                }`}
              >
                <Bug size={12} />
                {caughtRoaches.size}/3
              </span>
            )}

            <a
              href={resumePdf}
              download="suraj_cyriac.pdf"
              className="inline-flex items-center gap-1 rounded-full border-2 border-[#161420] bg-[#ffd166] px-2.5 py-1 font-mono text-[11px] font-bold text-[#161420] hover:bg-[#ffbe3b]"
            >
              <Download size={12} />
              <span className="hidden md:inline">Resume</span>
            </a>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-[#161420] bg-white text-[#161420] hover:bg-[#eee]"
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
          </div>
        </header>
      )}

      {/* Full Diegetic Close-Up Views (Inside TV, Inside Fridge, Walking Along Portraits, Tabletop Phone) */}
      <AnimatePresence mode="wait">
        {introDone && inspecting === 'living' && (
          <RetroTvView
            key="diegetic-tv"
            onStepBack={stepBack}
            onChannelFlip={() => playPop(muted)}
          />
        )}
        {introDone && inspecting === 'kitchen' && (
          <FridgeInteriorView key="diegetic-fridge" onStepBack={stepBack} />
        )}
        {introDone && inspecting === 'hallway' && (
          <HallwayPortraitsView
            key="diegetic-portraits"
            onStepBack={stepBack}
            onFlipPortrait={() => playPop(muted)}
          />
        )}
        {introDone && inspecting === 'phone' && (
          <RotaryPhoneView key="diegetic-phone" onStepBack={stepBack} />
        )}
      </AnimatePresence>

      {/* Bottom Typewriter Conversation Box (shown ONLY for Oggy conversations — hidden when inspecting objects!) */}
      <AnimatePresence mode="wait">
        {introDone && activeDialogue && (
          <motion.div
            key={`${room}-${doorstepStep}-${activeDialogue.mood}`}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
          >
            <div
              onClick={finishTyping}
              className="comic-panel flex w-full max-w-3xl flex-col gap-3 rounded-2xl bg-[#fff9ec] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border-[2.5px] border-[#161420] bg-[#4ea8de] shadow-[2px_2px_0_#161420]">
                  <div className="flex gap-1">
                    <span className="h-2.5 w-2 rounded-full border border-[#161420] bg-white" />
                    <span className="h-2.5 w-2 rounded-full border border-[#161420] bg-white" />
                  </div>
                  <span className="mt-0.5 h-2.5 w-3.5 rounded-full border border-[#161420] bg-[#ff2e3b]" />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-cartoon text-base font-bold text-[#161420]">Oggy</span>
                    <span className="rounded-full border border-[#161420] bg-[#ffd166] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#161420]">
                      {activeDialogue.mood}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-[#222]">{typedText}</p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                {actions.map((act) => (
                  <button
                    key={act.label}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      act.onClick();
                    }}
                    className={`comic-btn inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 font-cartoon text-sm font-bold ${
                      act.primary
                        ? 'bg-[#ff3b3b] text-white'
                        : 'bg-[#ffd166] text-[#161420]'
                    }`}
                  >
                    <span>{act.label}</span>
                    {act.primary && <ArrowRight size={14} />}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
