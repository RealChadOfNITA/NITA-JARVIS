import { useRef, useState } from 'react';
import {
  ScanEye,
  Crosshair,
  SunDim,
  Timer,
  DatabaseZap,
  Send,
  Sparkles,
  UserCheck,
  Video,
} from 'lucide-react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import WaveHeading from './WaveHeading';

const CORE_MODULES = [
  {
    code: 'MK-I // 01',
    title: 'MOG2 Motion Engine',
    summary:
      'OpenCV BackgroundSubtractorMOG2 learns your empty hostel room over 30 warmup frames and flags contours above 3,000 px.',
    specs: ['30-frame warmup', '3,000 px threshold', 'Local CPU only'],
    bg: 'bg-[#c1ff00] text-black',
    badge: 'bg-black text-[#c1ff00]',
    icon: ScanEye,
  },
  {
    code: 'MK-I // 02',
    title: 'Doorway ROI Target',
    summary:
      'Draw a custom rectangle around your hostel doorway before arming. Movement from ceiling fans or desk lamps outside the box is ignored.',
    specs: ['Interactive RoiSelector', 'Instant background reset', 'Full-frame fallback'],
    bg: 'bg-[#161616] text-[#faf3e0] border-2 border-[#faf3e0]/20',
    badge: 'bg-[#ff16be] text-[#faf3e0]',
    icon: Crosshair,
  },
  {
    code: 'MK-I // 03',
    title: 'Lighting-Shift Immunity',
    summary:
      'Hostel lights flickering or corridor switches flipping? Any frame where >60% of pixels shift at once is automatically rejected.',
    specs: ['0.60 frame threshold', 'Zero flicker spam', '3s alert cooldown'],
    bg: 'bg-[#4461ff] text-[#faf3e0]',
    badge: 'bg-black text-[#faf3e0]',
    icon: SunDim,
  },
  {
    code: 'MK-I // 04',
    title: '20s Exit Countdown',
    summary:
      'Hit Start Monitoring and walk out calmly. A 20-second HUD countdown with final 3-second audio beeps arms your room once you shut the door.',
    specs: ['20s arming buffer', 'Wake-lock enabled', 'Windows & macOS'],
    bg: 'bg-[#ff16be] text-[#faf3e0]',
    badge: 'bg-black text-[#c1ff00]',
    icon: Timer,
  },
  {
    code: 'MK-I // 05',
    title: 'RAM-Only 5-Shot Burst',
    summary:
      'On motion, JARVIS snaps 5 JPEGs spaced 1 second apart purely in memory (up to 50 queued offline) with exponential backoff retry.',
    specs: ['No local disk dump', '50-photo RAM ring', '5s–60s auto retry'],
    bg: 'bg-[#00a65b] text-black',
    badge: 'bg-black text-[#faf3e0]',
    icon: DatabaseZap,
  },
  {
    code: 'MK-I // 06',
    title: 'Telegram Edge Relay',
    summary:
      'One-time 10-minute link token connects your student profile via Supabase Edge Functions so bot credentials never touch your laptop.',
    specs: ['Supabase Auth JWT', 'Hostel/Block/Room tag', 'Instant photo push'],
    bg: 'bg-[#161616] text-[#faf3e0] border-2 border-[#c1ff00]/50',
    badge: 'bg-[#c1ff00] text-black',
    icon: Send,
  },
];

const ROADMAP_MODULES = [
  {
    code: 'ROADMAP // MK-II',
    title: 'Authorized Face Whitelist',
    summary:
      'Planned on-device face embeddings so roommates entering during permitted hours do not trigger intrusion bursts.',
    specs: ['On-device embeddings', 'Roommate profiles', 'Planned'],
    icon: UserCheck,
  },
  {
    code: 'ROADMAP // MK-II',
    title: 'On-Demand Snapshot & Stream',
    summary:
      'Planned Telegram /snapshot command and peer-to-peer live check-in when you receive an alert away from the hostel.',
    specs: ['Telegram /snapshot', 'Encrypted relay', 'Planned'],
    icon: Video,
  },
  {
    code: 'ROADMAP // MK-II',
    title: 'Class-Timetable Auto-Arm',
    summary:
      'Planned schedule rules to automatically arm and disarm your room around NIT Agartala lecture & lab slots.',
    specs: ['Schedule profiles', 'One-tap override', 'Planned'],
    icon: Sparkles,
  },
];

export default function ModulesSection() {
  const sectionRef = useRef(null);
  const [tab, setTab] = useState('live');

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.from('.module-card-anim', {
        y: 36,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.modules-grid-wrap',
          start: 'top 84%',
          once: true,
        },
      });
    },
    { scope: sectionRef, dependencies: [tab] }
  );

  return (
    <section ref={sectionRef} id="modules" className="border-t border-white/15 bg-black py-20 md:py-28">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        {/* Header + Filter Switch */}
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono-hud mb-3 text-xs font-bold tracking-[0.22em] text-[#ff16be] uppercase">
              02 // CORE ARCHITECTURE
            </p>
            <WaveHeading
              as="h2"
              waveColor="#ff16be"
              className="font-display text-4xl sm:text-5xl md:text-7xl uppercase leading-[0.92] text-[#faf3e0]"
            >
              BUILT FOR HOSTELS
            </WaveHeading>
          </div>

          <div
            role="tablist"
            aria-label="Module filter"
            className="inline-flex rounded-full border border-white/20 bg-[#161616] p-1.5 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'live'}
              onClick={() => setTab('live')}
              className={`rounded-full px-5 py-2.5 font-display text-xs uppercase tracking-wider transition-colors ${
                tab === 'live' ? 'bg-[#c1ff00] text-black' : 'text-[#faf3e0]/75 hover:text-[#faf3e0]'
              }`}
            >
              LIVE IN MARK-I (6)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'roadmap'}
              onClick={() => setTab('roadmap')}
              className={`rounded-full px-5 py-2.5 font-display text-xs uppercase tracking-wider transition-colors ${
                tab === 'roadmap'
                  ? 'bg-[#ff16be] text-[#faf3e0]'
                  : 'text-[#faf3e0]/75 hover:text-[#faf3e0]'
              }`}
            >
              MK-II ROADMAP (3)
            </button>
          </div>
        </div>

        {/* Cards Grid */}
        {tab === 'live' ? (
          <div className="modules-grid-wrap grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CORE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <article
                  key={mod.code}
                  className={`module-card-anim group flex flex-col justify-between rounded-3xl p-6 sm:p-7 transition-transform duration-300 hover:-translate-y-1.5 ${mod.bg}`}
                >
                  <div>
                    <div className="mb-6 flex items-center justify-between">
                      <span
                        className={`rounded-full px-3 py-1 font-mono-hud text-[10px] font-bold tracking-wider uppercase ${mod.badge}`}
                      >
                        {mod.code}
                      </span>
                      <Icon size={24} strokeWidth={2.2} className="transition-transform duration-300 group-hover:rotate-12" />
                    </div>
                    <h3 className="font-display text-2xl uppercase leading-tight mb-3">
                      {mod.title}
                    </h3>
                    <p className="font-sans text-sm sm:text-base leading-relaxed opacity-90">
                      {mod.summary}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2 border-t border-current/15 pt-4">
                    {mod.specs.map((spec) => (
                      <span
                        key={spec}
                        className="rounded-lg border border-current/25 px-2.5 py-1 font-mono-hud text-[10px] font-semibold uppercase"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="modules-grid-wrap grid grid-cols-1 gap-5 md:grid-cols-3">
            {ROADMAP_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <article
                  key={mod.title}
                  className="module-card-anim flex flex-col justify-between rounded-3xl border-2 border-dashed border-[#ff16be]/60 bg-[#140d18] p-7 text-[#faf3e0]"
                >
                  <div>
                    <div className="mb-6 flex items-center justify-between">
                      <span className="rounded-full bg-[#ff16be] px-3 py-1 font-mono-hud text-[10px] font-bold tracking-wider text-[#faf3e0] uppercase">
                        {mod.code}
                      </span>
                      <Icon size={24} className="text-[#ff16be]" />
                    </div>
                    <h3 className="font-display text-2xl uppercase leading-tight mb-3">
                      {mod.title}
                    </h3>
                    <p className="font-sans text-sm sm:text-base leading-relaxed text-[#faf3e0]/80">
                      {mod.summary}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2 border-t border-white/15 pt-4">
                    {mod.specs.map((spec) => (
                      <span
                        key={spec}
                        className="rounded-lg border border-white/20 px-2.5 py-1 font-mono-hud text-[10px] font-semibold text-[#faf3e0]/80 uppercase"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
