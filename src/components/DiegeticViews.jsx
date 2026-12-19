import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Download,
  Lock,
  Check,
  AlertCircle,
  Snowflake,
  Radio,
} from 'lucide-react';

import book from '../assets/images/book.png';
import spectrum from '../assets/images/spectrum.png';
import dietcraft from '../assets/images/dietcraft.png';
import weather from '../assets/images/weather.png';
import poster from '../assets/images/poster.png';
import landing from '../assets/images/landing.png';
import adminQuiz from '../assets/images/admin_quiz.png';
import adminAnnouncements from '../assets/images/admin_announcements.png';
import resumePdf from '../assets/resume/suraj_cyriac.pdf';

const ME = {
  email: 'surajcyriacjes@gmail.com',
  phone: '+91 90728 31678',
  whatsapp: 'https://wa.me/919072831678',
  github: 'https://github.com/surajcyriac',
  linkedin: 'https://www.linkedin.com/in/surajcyriacjes/',
};

const PROJECTS = [
  {
    ch: '01',
    title: 'Catalyst PSC',
    tag: 'Live Platform · Web + Android',
    summary:
      'End-to-end exam preparation platform serving 232 active students with 230 video lectures, 150 daily quizzes, leaderboards, and a unified Node/MongoDB API.',
    tech: ['React 19', 'TypeScript', 'React Native', 'Expo', 'Node.js', 'MongoDB'],
    image: landing,
    live: 'https://catalysingyourfuture.com',
  },
  {
    ch: '02',
    title: 'DietCraft',
    tag: 'AI Application · Full-Stack',
    summary:
      'LLM-driven diet and workout planner with rate-limited Express APIs, schema-validated JSON output, live BMR/TDEE math, and regional food filters.',
    tech: ['React', 'TypeScript', 'Node.js', 'Express', 'OpenRouter'],
    image: dietcraft,
    github: 'https://github.com/surajcyriac/dietmaker',
  },
  {
    ch: '03',
    title: 'Spectrum Visionary',
    tag: 'Client Production · Performance',
    summary:
      'Pixel-accurate electronics product showcase built solo from Figma specifications and tuned to keep dense photography and motion butter-smooth.',
    tech: ['React', 'Figma to Code', 'Motion', 'Performance'],
    image: spectrum,
    live: 'https://spectrumvisionary.com/',
  },
  {
    ch: '04',
    title: 'Open Library',
    tag: 'MERN Platform · Admin Workflow',
    summary:
      'Full-stack reading and publishing platform where readers upload, edit, and explore books behind a moderated admin publishing pipeline.',
    tech: ['React', 'Node.js', 'Express', 'MongoDB'],
    image: book,
    live: 'https://my-project-coral-six.vercel.app/',
    github: 'https://github.com/surajcyriac/my-project',
  },
  {
    ch: '05',
    title: 'Weather Index',
    tag: 'Real-Time Interface · API',
    summary:
      'Fast city lookup and live atmospheric telemetry powered by the OpenWeatherMap API with responsive condition states.',
    tech: ['React', 'Material-UI', 'OpenWeatherMap'],
    image: weather,
    live: 'https://react-weather-app-ruby-two.vercel.app/',
    github: 'https://github.com/surajcyriac/react-weatherApp',
  },
];

const CATALYST_SCREENS = [
  { label: 'Overview', src: poster, fit: 'contain' },
  { label: 'Landing', src: landing, fit: 'cover' },
  { label: 'Quiz Admin', src: adminQuiz, fit: 'cover' },
  { label: 'Broadcasts', src: adminAnnouncements, fit: 'cover' },
];

const CATALYST_FIXES = [
  'Moved API off Railway default subdomain to a custom domain to fix Indian carrier Android blocks.',
  'Built 24h JWT access + 30d rotating refresh tokens with expo-secure-store and Axios 401 request queuing.',
  'Cut initial home payload by 90%+ by fetching 5 videos per category instead of 200 upfront.',
  'Served 230 lectures via YouTube embeds for zero video storage overhead.',
  'Hotfixed a post-launch Mongoose enum mismatch with zero student downtime.',
];

const FRIDGE_SHELVES = [
  {
    name: 'Shelf 01 · Frontend',
    tint: '#bae6fd',
    items: [
      { label: 'React', kind: 'Milk Carton', bg: '#60a5fa' },
      { label: 'TypeScript', kind: 'Soda Can', bg: '#38bdf8' },
      { label: 'JavaScript', kind: 'Juice Box', bg: '#fde047' },
      { label: 'Tailwind CSS', kind: 'Ice Pop', bg: '#22d3ee' },
      { label: 'Framer Motion', kind: 'Energy Can', bg: '#f472b6' },
      { label: 'Three.js / WebGPU', kind: 'Glow Jar', bg: '#a78bfa' },
      { label: 'HTML5 / CSS3', kind: 'Jam Jar', bg: '#fb923c' },
      { label: 'Vite', kind: 'Fizz Bottle', bg: '#c084fc' },
    ],
  },
  {
    name: 'Shelf 02 · Mobile',
    tint: '#bbf7d0',
    items: [
      { label: 'React Native', kind: 'Cold Brew', bg: '#34d399' },
      { label: 'Expo', kind: 'Yogurt Cup', bg: '#6ee7b7' },
      { label: 'Expo Router', kind: 'Smoothie', bg: '#5eead4' },
      { label: 'expo-secure-store', kind: 'Sealed Tub', bg: '#2dd4bf' },
    ],
  },
  {
    name: 'Shelf 03 · Backend & Data',
    tint: '#fef08a',
    items: [
      { label: 'Node.js', kind: 'Green Tea', bg: '#4ade80' },
      { label: 'Express.js', kind: 'Espresso', bg: '#facc15' },
      { label: 'MongoDB', kind: 'Pickle Jar', bg: '#86efac' },
      { label: 'Mongoose', kind: 'Sauce Bottle', bg: '#fbbf24' },
      { label: 'REST APIs', kind: 'Cheese Block', bg: '#fde047' },
      { label: 'JWT Auth', kind: 'Locked Jar', bg: '#f87171' },
    ],
  },
  {
    name: 'Shelf 04 · Tooling & Ops',
    tint: '#fbcfe8',
    items: [
      { label: 'Git & GitHub', kind: 'Butter Stick', bg: '#f472b6' },
      { label: 'GitLab', kind: 'Orange Soda', bg: '#fb923c' },
      { label: 'Postman', kind: 'Hot Sauce', bg: '#f97316' },
      { label: 'Vercel', kind: 'Chilled Can', bg: '#e2e8f0' },
      { label: 'Railway', kind: 'Berry Jam', bg: '#c084fc' },
      { label: 'MongoDB Atlas', kind: 'Cloud Yogurt', bg: '#67e8f9' },
    ],
  },
];

const PORTRAITS = [
  {
    num: '01',
    badge: 'CURRENT ROLE',
    frameBg: '#ffd166',
    wallAccent: '#9b7ede',
    tilt: -2.2,
    role: 'Frontend Developer',
    company: '3N Falcon',
    subtitle: 'Back office for the Falcon Group of Companies, Dubai',
    when: 'November 2026 — Present',
    location: 'India Office · Dubai-Based Team',
    points: [
      'Sole developer in the India office, owning frontend execution while collaborating directly with a Dubai-based engineering team and reporting manager.',
      "Building internal business applications powering the Falcon Group's daily operations in Dubai.",
    ],
  },
  {
    num: '02',
    badge: 'FREELANCE',
    frameBg: '#06d6a0',
    wallAccent: '#4ea8de',
    tilt: 1.8,
    role: 'Freelance Full-Stack Developer',
    company: 'Catalyst PSC',
    subtitle: 'Remote Client Engagement · Live Production Platform',
    when: 'May 2026 — July 2026',
    location: 'Remote · Kerala, India',
    points: [
      'Built JWT access & 30-day rotating refresh auth shared across the React web portal and Expo Android app.',
      'Turned Google Stitch designs into production React + TypeScript screens, authored MongoDB APIs, and fixed carrier-level Android connectivity blocks.',
    ],
  },
  {
    num: '03',
    badge: 'INTERNSHIP',
    frameBg: '#4ea8de',
    wallAccent: '#ff6b9d',
    tilt: -1.6,
    role: 'Frontend Developer Intern',
    company: 'UnaireSync',
    subtitle: 'Web & React Native Product Engineering',
    when: 'February 2025 — January 2026',
    location: 'On-Site / Hybrid',
    points: [
      'Built spectrumvisionary.com solo from Figma designs and tuned animation & image performance for smooth scrolling.',
      'Created a webpage-to-PDF export utility, prototyped WhatsApp integration, and shipped features in a 3-person React Native team.',
    ],
  },
  {
    num: '04',
    badge: 'INTERNSHIP',
    frameBg: '#ff6b9d',
    wallAccent: '#ffd166',
    tilt: 2.1,
    role: 'Full-Stack Developer Intern',
    company: 'Luminar Technolab',
    subtitle: 'MERN Stack Engineering Foundation',
    when: 'June 2024 — December 2024',
    location: 'Kerala, India',
    points: [
      'Built and deployed full-stack MERN applications with CRUD workflows, authentication, and REST APIs.',
      'Participated in agile sprint cycles and peer code reviews.',
    ],
  },
];

function formatZone(timeZone) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    }).format(new Date());
  } catch {
    return '--:--';
  }
}

/* ========================================================================== */
/* 1. LIVING ROOM -> WATCHING PROJECTS DIRECTLY INSIDE OGGY'S RETRO CRT TV    */
/* ========================================================================== */

export function RetroTvView({ onStepBack, onChannelFlip }) {
  const [channel, setChannel] = useState(0); // 0..4 projects, 5 = Catalyst Case Study
  const [screenIdx, setScreenIdx] = useState(0);

  const pickChannel = (idx) => {
    setChannel(idx);
    onChannelFlip?.();
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.72 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.78 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#231936]/92 px-4 pb-6 pt-18 backdrop-blur-sm"
    >
      {/* Back Button */}
      <button
        type="button"
        onClick={onStepBack}
        className="comic-btn fixed left-4 top-18 z-50 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ffd166] px-4 py-2 font-cartoon text-sm font-bold text-[#161420] md:left-8"
      >
        <ArrowLeft size={16} />
        <span>Step Back from TV</span>
      </button>

      {/* Chunky Cartoon Retro CRT TV Casing */}
      <div className="comic-panel relative w-full max-w-5xl rounded-[2.2rem] bg-[#4a4e69] p-4 sm:p-6">
        {/* Bunny-Ear Antennas on Top of TV */}
        <div aria-hidden="true" className="pointer-events-none absolute -top-9 left-1/2 flex -translate-x-1/2 items-end gap-10">
          <div className="h-10 w-1.5 -rotate-[26deg] rounded-full bg-[#161420]" />
          <div className="h-10 w-1.5 rotate-[26deg] rounded-full bg-[#161420]" />
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_11rem]">
          {/* Curved Glowing CRT Glass Screen */}
          <div className="relative overflow-hidden rounded-[1.5rem] border-[4px] border-[#161420] bg-[#0f1722] text-white shadow-[inset_0_0_40px_rgba(0,0,0,0.75)]">
            {/* Subtle CRT Scanlines Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 opacity-[0.12]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 4px)',
              }}
            />

            {/* Vintage Green Phosphor OSD Top Strip */}
            <div className="relative z-10 flex items-center justify-between border-b border-white/15 bg-black/45 px-5 py-2.5 font-mono text-xs text-[#4ade80]">
              <span className="inline-flex items-center gap-2">
                <Radio size={13} className="animate-pulse" />
                {channel < 5 ? `CH ${PROJECTS[channel].ch} · SELECTED WORK` : 'CH 06 · CATALYST PSC CASE STUDY'}
              </span>
              <span className="text-white/60">OGGY-VISION CRT</span>
            </div>

            {/* Broadcast Content Inside the TV */}
            <div className="relative z-10 max-h-[64vh] overflow-y-auto p-5 sm:p-6">
              <AnimatePresence mode="wait">
                {channel < 5 ? (
                  <motion.div
                    key={PROJECTS[channel].ch}
                    initial={{ opacity: 0, scaleY: 0.92 }}
                    animate={{ opacity: 1, scaleY: 1 }}
                    exit={{ opacity: 0, scaleY: 0.92 }}
                    transition={{ duration: 0.2 }}
                    className="grid gap-6 md:grid-cols-[1.15fr_1fr] md:items-center"
                  >
                    <div className="overflow-hidden rounded-xl border-2 border-white/25 bg-black">
                      <img
                        src={PROJECTS[channel].image}
                        alt={`${PROJECTS[channel].title} screenshot`}
                        className="h-56 w-full object-cover object-top sm:h-64"
                      />
                    </div>
                    <div>
                      <span className="font-mono text-xs uppercase tracking-wider text-[#ffd166]">
                        {PROJECTS[channel].tag}
                      </span>
                      <h2 className="mt-1 font-cartoon text-3xl font-bold text-white sm:text-4xl">
                        {PROJECTS[channel].title}
                      </h2>
                      <p className="mt-3 text-sm leading-relaxed text-slate-200">
                        {PROJECTS[channel].summary}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {PROJECTS[channel].tech.map((t) => (
                          <span
                            key={t}
                            className="rounded border border-white/25 bg-white/10 px-2.5 py-1 font-mono text-[11px] text-white"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                      <div className="mt-5 flex flex-wrap gap-2.5">
                        {PROJECTS[channel].live && (
                          <a
                            href={PROJECTS[channel].live}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="comic-btn inline-flex items-center gap-1.5 rounded-lg bg-[#4ade80] px-4 py-2 text-xs font-bold text-[#161420]"
                          >
                            Visit Live Site <ArrowUpRight size={14} />
                          </a>
                        )}
                        {PROJECTS[channel].github && (
                          <a
                            href={PROJECTS[channel].github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="comic-btn inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#161420]"
                          >
                            View Source <ArrowUpRight size={14} />
                          </a>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="case-study"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-cartoon text-2xl font-bold text-white sm:text-3xl">
                          Catalyst PSC — Live Production Case Study
                        </h2>
                        <p className="font-mono text-xs text-[#4ade80]">
                          232 Active Students · 230 Lectures · 150 Quizzes · Malayalam &amp; English
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href="https://catalysingyourfuture.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="comic-btn inline-flex items-center gap-1 rounded-lg bg-[#4ade80] px-3.5 py-1.5 text-xs font-bold text-[#161420]"
                        >
                          Live Site <ArrowUpRight size={13} />
                        </a>
                        <span className="inline-flex items-center gap-1 rounded border border-white/25 bg-white/10 px-2.5 py-1.5 font-mono text-[11px] text-white/80">
                          <Lock size={11} /> Private Repo
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-[1.1fr_1fr]">
                      <div>
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {CATALYST_SCREENS.map((s, i) => (
                            <button
                              key={s.label}
                              type="button"
                              onClick={() => setScreenIdx(i)}
                              className={`cursor-pointer rounded border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                                screenIdx === i
                                  ? 'border-[#4ade80] bg-[#4ade80] text-[#161420]'
                                  : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                              }`}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                        <div className="overflow-hidden rounded-xl border border-white/25 bg-black">
                          <img
                            src={CATALYST_SCREENS[screenIdx].src}
                            alt={CATALYST_SCREENS[screenIdx].label}
                            className={`h-48 w-full ${
                              CATALYST_SCREENS[screenIdx].fit === 'contain' ? 'object-contain' : 'object-cover object-top'
                            }`}
                          />
                        </div>
                      </div>
                      <ul className="space-y-2 text-xs leading-relaxed text-slate-200">
                        {CATALYST_FIXES.map((fix, i) => (
                          <li key={fix} className="flex gap-2">
                            <span className="font-mono font-bold text-[#ffd166]">0{i + 1}.</span>
                            <span>{fix}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Physical Right-Side TV Channel Dial & Controls Panel */}
          <div className="flex flex-col justify-between rounded-2xl border-[3px] border-[#161420] bg-[#2f3247] p-3.5 text-white">
            <div>
              <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-white/60">
                <span>CHANNELS</span>
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff3b3b] shadow-[0_0_8px_#ff3b3b]" />
              </div>
              <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-1">
                {PROJECTS.map((p, i) => (
                  <button
                    key={p.ch}
                    type="button"
                    onClick={() => pickChannel(i)}
                    className={`comic-btn cursor-pointer rounded-lg px-2.5 py-2 text-left font-mono text-[11px] font-bold ${
                      channel === i
                        ? 'bg-[#ffd166] text-[#161420]'
                        : 'bg-[#fff9ec] text-[#161420] hover:bg-[#ffe8a3]'
                    }`}
                  >
                    CH {p.ch} · {p.title.split(' ')[0]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => pickChannel(5)}
                  className={`comic-btn cursor-pointer rounded-lg px-2.5 py-2 text-left font-mono text-[11px] font-bold ${
                    channel === 5
                      ? 'bg-[#ff3b3b] text-white'
                      : 'bg-[#ffd6d6] text-[#161420] hover:bg-[#ffb3b3]'
                  }`}
                >
                  CH 06 · CASE STUDY
                </button>
              </div>
            </div>

            {/* Decorative Retro Speaker Slits */}
            <div className="mt-4 hidden space-y-1.5 lg:block" aria-hidden="true">
              {[0, 1, 2, 3].map((s) => (
                <div key={s} className="h-1.5 rounded-full bg-[#161420]/70" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ========================================================================== */
/* 2. KITCHEN -> LOOKING DIRECTLY INSIDE OGGY'S GLOWING OPEN FRIDGE SHELVES   */
/* ========================================================================== */

export function FridgeInteriorView({ onStepBack }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.72 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.78 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d3b4c]/90 px-4 pb-6 pt-18 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={onStepBack}
        className="comic-btn fixed left-4 top-18 z-50 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ffd166] px-4 py-2 font-cartoon text-sm font-bold text-[#161420] md:left-8"
      >
        <ArrowLeft size={16} />
        <span>Step Back from Fridge</span>
      </button>

      {/* Inside Oggy's Chunky White Rounded Cartoon Fridge */}
      <div className="comic-panel relative flex max-h-[82vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2.2rem] bg-gradient-to-b from-[#e0f7ff] via-[#c7f0ff] to-[#a7e6fc] p-4 sm:p-6">
        {/* Top Glowing Fridge Bulb */}
        <div className="mx-auto mb-3 flex items-center gap-2 rounded-full border-2 border-[#161420] bg-[#fffbeb] px-4 py-1 font-mono text-xs font-bold text-[#161420] shadow-[0_0_24px_rgba(255,251,235,0.95)]">
          <Snowflake size={14} className="text-[#0284c7]" />
          <span>INSIDE OGGY&apos;S FRIDGE · SURAJ&apos;S TECH STACK</span>
        </div>

        <div className="space-y-4 overflow-y-auto pr-1">
          {/* Frosty Top Freezer Drawer — Next.js 99% Easter Egg */}
          <div className="rounded-2xl border-[3px] border-[#161420] bg-[#1e3a5f] p-3.5 text-white shadow-[inset_0_2px_12px_rgba(147,197,253,0.4)]">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#bae6fd]">
              <span className="font-bold">TOP FREEZER DRAWER // LOADING NEXT.JS...</span>
              <span className="font-bold text-[#ffd166] tabular">99%</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-[#161420] bg-black/40">
              <div className="h-full w-[99%] bg-[#ffd166]" />
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-sky-200/85">
              Joey, Marky &amp; Dee Dee froze the last 1% — stuck at 99% like every progress bar.
            </p>
          </div>

          {/* 4 Physical Glass Fridge Shelves Stocked with Skill Jars/Cartons */}
          {FRIDGE_SHELVES.map((shelf) => (
            <div
              key={shelf.name}
              className="rounded-2xl border-[2.5px] border-[#161420] bg-white/55 p-3.5 backdrop-blur-xs"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <span className="font-cartoon text-sm font-bold text-[#161420]">{shelf.name}</span>
                <span className="font-mono text-[10px] uppercase text-[#0369a1]">Chilled &amp; Ready</span>
              </div>
              <div className="flex flex-wrap items-end gap-2.5">
                {shelf.items.map((item) => (
                  <motion.div
                    key={item.label}
                    whileHover={{ y: -5, rotate: -2 }}
                    className="flex flex-col items-center rounded-xl border-2 border-[#161420] px-3 py-2 text-center shadow-[3px_3px_0_#161420]"
                    style={{ backgroundColor: item.bg }}
                  >
                    <span className="font-mono text-[9px] font-bold uppercase text-[#161420]/70">
                      {item.kind}
                    </span>
                    <span className="font-cartoon text-sm font-bold text-[#161420]">
                      {item.label}
                    </span>
                  </motion.div>
                ))}
              </div>
              {/* Physical Glass Shelf Lip */}
              <div className="mt-3 h-2 w-full rounded-full border border-[#161420]/40 bg-gradient-to-r from-[#bae6fd] via-white to-[#bae6fd]" />
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ========================================================================== */
/* 3. HALLWAY -> WALKING ALONG THE WALL LOOKING DIRECTLY INTO EACH PORTRAIT   */
/* ========================================================================== */

export function HallwayPortraitsView({ onStepBack, onFlipPortrait }) {
  const [index, setIndex] = useState(0);
  const [clocks, setClocks] = useState(() => ({
    ist: formatZone('Asia/Kolkata'),
    gst: formatZone('Asia/Dubai'),
  }));

  useEffect(() => {
    const id = setInterval(() => {
      setClocks({ ist: formatZone('Asia/Kolkata'), gst: formatZone('Asia/Dubai') });
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const current = PORTRAITS[index];
  const step = (dir) => {
    onFlipPortrait?.();
    setIndex((prev) => (prev + dir + PORTRAITS.length) % PORTRAITS.length);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.78 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.82 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-30 flex flex-col items-center justify-center px-4 pb-6 pt-18"
      style={{
        backgroundImage:
          'repeating-linear-gradient(90deg, #b89ae8 0px, #b89ae8 54px, #c9b0f2 54px, #c9b0f2 108px)',
      }}
    >
      <button
        type="button"
        onClick={onStepBack}
        className="comic-btn fixed left-4 top-18 z-50 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ffd166] px-4 py-2 font-cartoon text-sm font-bold text-[#161420] md:left-8"
      >
        <ArrowLeft size={16} />
        <span>Step Back into Hallway</span>
      </button>

      {/* Vintage Hallway Wall Clock Plaque (Live Kottayam IST <-> Dubai GST) */}
      <div className="comic-panel mb-5 rounded-full bg-[#fff9ec] px-5 py-1.5 font-mono text-xs font-bold text-[#161420] tabular">
        HALLWAY GALLERY · Kottayam {clocks.ist} IST &harr; Dubai {clocks.gst} GST
      </div>

      {/* Panning Crooked Cartoon Picture Frame Holding the Career Entry Directly Inside! */}
      <div className="flex w-full max-w-3xl items-center justify-center gap-3 sm:gap-5">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous portrait"
          className="comic-btn flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#fff9ec] text-[#161420] hover:bg-[#ffd166]"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="relative w-full max-w-xl">
          {/* Hanging Nail & String Above the Frame */}
          <div aria-hidden="true" className="mx-auto flex flex-col items-center">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[#161420] bg-[#ffd166]" />
            <div className="h-6 w-24 border-x-2 border-t-0 border-[#161420]/60 [clip-path:polygon(50%_0,0_100%,100%_100%)]" />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={current.num}
              initial={{ opacity: 0, x: 70, rotate: current.tilt * 1.5 }}
              animate={{ opacity: 1, x: 0, rotate: current.tilt }}
              exit={{ opacity: 0, x: -70, rotate: -current.tilt }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="comic-panel rounded-2xl p-4 sm:p-5"
              style={{ backgroundColor: current.frameBg }}
            >
              {/* Inner Matted Canvas Inside the Picture Frame */}
              <div className="rounded-xl border-[3px] border-[#161420] bg-[#fff9ec] p-5 text-[#161420] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#161420]/15 pb-3">
                  <span
                    className="rounded-full border-2 border-[#161420] px-3 py-0.5 font-mono text-[11px] font-bold"
                    style={{ backgroundColor: current.frameBg }}
                  >
                    PORTRAIT {current.num} / 04 · {current.badge}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#555] tabular">
                    {current.when}
                  </span>
                </div>

                <h2 className="mt-4 font-cartoon text-3xl font-bold leading-tight text-[#161420]">
                  {current.role}
                </h2>
                <p className="mt-1 font-cartoon text-lg font-bold text-[#7b2cbf]">
                  {current.company}
                </p>
                <p className="font-mono text-xs text-[#555]">
                  {current.subtitle} · {current.location}
                </p>

                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#222]">
                  {current.points.map((pt) => (
                    <li key={pt} className="flex gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full border border-[#161420] bg-[#ffd166]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Golden Museum Brass Plaque Under the Frame */}
          <div className="mt-5 flex justify-center gap-2">
            {PORTRAITS.map((p, i) => (
              <button
                key={p.num}
                type="button"
                onClick={() => {
                  onFlipPortrait?.();
                  setIndex(i);
                }}
                className={`comic-btn cursor-pointer rounded-lg px-3 py-1 font-mono text-xs font-bold ${
                  index === i ? 'bg-[#161420] text-[#ffd166]' : 'bg-[#fff9ec] text-[#161420]'
                }`}
              >
                {p.num} · {p.company.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next portrait"
          className="comic-btn flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#fff9ec] text-[#161420] hover:bg-[#ffd166]"
        >
          <ArrowRight size={20} />
        </button>
      </div>
    </motion.div>
  );
}

/* ========================================================================== */
/* 4. PHONE CORNER -> CLOSE-UP ON YELLOW TABLE, RED ROTARY PHONE & NOTEPAD    */
/* ========================================================================== */

export function RotaryPhoneView({ onStepBack }) {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');

  const set = (k) => (e) => {
    setForm((prev) => ({ ...prev, [k]: e.target.value }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = 'Enter your name.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Enter a valid email.';
    }
    if (form.message.trim().length < 10) next.message = 'At least 10 characters please.';
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }

    setStatus('sending');
    try {
      const res = await fetch('https://formspree.io/f/xwkzqgqv', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, _replyto: form.email, _subject: 'Portfolio contact form' }),
      });
      if (!res.ok) throw new Error('failed');
      setStatus('success');
      setForm({ name: '', email: '', message: '' });
      setErrors({});
    } catch {
      setStatus('error');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.76 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#332247]/92 px-4 pb-6 pt-18 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={onStepBack}
        className="comic-btn fixed left-4 top-18 z-50 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ffd166] px-4 py-2 font-cartoon text-sm font-bold text-[#161420] md:left-8"
      >
        <ArrowLeft size={16} />
        <span>Step Back from Phone</span>
      </button>

      {/* Tabletop Close-Up: Speed-Dial Red Phone Directory + Lined Spiral Message Notepad */}
      <div className="comic-panel grid w-full max-w-4xl gap-5 rounded-[2rem] bg-[#ffd166] p-5 sm:p-7 md:grid-cols-2">
        {/* Left: Speed-Dial Red Phone Card */}
        <div className="flex flex-col justify-between rounded-2xl border-[3px] border-[#161420] bg-[#ff3b3b] p-5 text-white">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-[#ffd166]">
              OGGY&apos;S SPEED-DIAL DIRECTORY
            </span>
            <h2 className="mt-1 font-cartoon text-3xl font-bold">Ring Suraj Directly</h2>
            <p className="mt-1 text-xs text-white/85">
              Fastest replies via Email or WhatsApp — usually within 24 hours.
            </p>

            <div className="mt-4 space-y-2">
              {[
                ['Email', ME.email, `mailto:${ME.email}`],
                ['Phone', ME.phone, `tel:${ME.phone.replace(/\s/g, '')}`],
                ['WhatsApp', 'Direct Message', ME.whatsapp],
                ['LinkedIn', '/in/surajcyriacjes', ME.linkedin],
                ['GitHub', '@surajcyriac', ME.github],
              ].map(([label, val, href]) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="comic-btn flex items-center justify-between rounded-xl bg-[#fff9ec] px-3.5 py-2 text-xs font-semibold text-[#161420]"
                >
                  <span className="font-mono text-[10px] uppercase text-[#666]">{label}</span>
                  <span className="inline-flex items-center gap-1 font-bold">
                    {val} <ArrowUpRight size={13} />
                  </span>
                </a>
              ))}
            </div>
          </div>

          <a
            href={resumePdf}
            download="suraj_cyriac.pdf"
            className="comic-btn mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#ffd166] px-4 py-2.5 font-cartoon text-sm font-bold text-[#161420]"
          >
            <Download size={16} /> Download Resume PDF
          </a>
        </div>

        {/* Right: Spiral Cartoon Message Notepad */}
        <form
          onSubmit={submit}
          noValidate
          className="flex flex-col justify-between rounded-2xl border-[3px] border-[#161420] bg-[#fff9ec] p-5 text-[#161420]"
        >
          <div className="space-y-3">
            <div className="border-b-2 border-dashed border-[#161420]/25 pb-2">
              <span className="font-mono text-[11px] font-bold uppercase text-[#7b2cbf]">
                TABLETOP MESSAGE NOTEPAD
              </span>
              <h3 className="font-cartoon text-2xl font-bold">Leave a Note for Suraj</h3>
            </div>

            <div>
              <label htmlFor="pad-name" className="block font-mono text-[11px] font-bold text-[#555]">
                Your Name
              </label>
              <input
                id="pad-name"
                name="name"
                type="text"
                value={form.name}
                onChange={set('name')}
                placeholder="Name"
                className="mt-1 w-full rounded-lg border-2 border-[#161420] bg-white px-3 py-2 text-sm focus:outline-none"
              />
              {errors.name && (
                <p className="mt-1 flex items-center gap-1 text-xs font-bold text-[#d90429]">
                  <AlertCircle size={12} /> {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="pad-email" className="block font-mono text-[11px] font-bold text-[#555]">
                Your Email
              </label>
              <input
                id="pad-email"
                name="email"
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="you@company.com"
                className="mt-1 w-full rounded-lg border-2 border-[#161420] bg-white px-3 py-2 text-sm focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 flex items-center gap-1 text-xs font-bold text-[#d90429]">
                  <AlertCircle size={12} /> {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="pad-msg" className="block font-mono text-[11px] font-bold text-[#555]">
                Message
              </label>
              <textarea
                id="pad-msg"
                name="message"
                rows="3"
                value={form.message}
                onChange={set('message')}
                placeholder="Tell me about the project, role, or idea..."
                className="mt-1 w-full rounded-lg border-2 border-[#161420] bg-white px-3 py-2 text-sm focus:outline-none"
              />
              {errors.message && (
                <p className="mt-1 flex items-center gap-1 text-xs font-bold text-[#d90429]">
                  <AlertCircle size={12} /> {errors.message}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={status === 'sending'}
              className="comic-btn cursor-pointer rounded-xl bg-[#4ea8de] px-5 py-2.5 font-cartoon text-sm font-bold text-white disabled:opacity-50"
            >
              {status === 'sending' ? 'Sending...' : 'Send Note'}
            </button>
            {status === 'success' && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <Check size={14} /> Note delivered!
              </span>
            )}
            {status === 'error' && (
              <span className="text-xs font-bold text-[#d90429]">Failed — use Email link.</span>
            )}
          </div>
        </form>
      </div>
    </motion.div>
  );
}
