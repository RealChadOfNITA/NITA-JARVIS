import { useRef, useState } from 'react';
import { Monitor, Apple, Terminal, Copy, Check, ChevronDown } from 'lucide-react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import WaveHeading from './WaveHeading';
import ShiftButton from './ShiftButton';

const PLATFORMS = [
  {
    id: 'windows',
    title: 'Windows Agent',
    subtitle: 'Windows 10 / 11 (x64)',
    metric: 'NITA-JARVIS.exe',
    badge: 'READY-TO-RUN EXE',
    command:
      'Invoke-WebRequest -Uri "https://github.com/RealChadOfNITA/NITA-JARVIS/releases/download/v2.0.0/NITA-JARVIS.exe" -OutFile "NITA-JARVIS.exe"; .\\NITA-JARVIS.exe',
    url: 'https://github.com/RealChadOfNITA/NITA-JARVIS/releases/download/v2.0.0/NITA-JARVIS.exe',
    ctaLabel: 'DOWNLOAD .EXE',
    bullets: [
      'DirectShow (CAP_DSHOW) webcam pipeline',
      'Windows sleep prevention while armed',
      'Built-in audio countdown beeps',
    ],
    icon: Monitor,
  },
  {
    id: 'macos',
    title: 'macOS Agent',
    subtitle: 'Apple Silicon (M1–M4)',
    metric: 'NITA_JARVIS_macOS.dmg',
    badge: 'APPLE SILICON DMG',
    command:
      'curl -L -o NITA_JARVIS_macOS.dmg "https://github.com/RealChadOfNITA/NITA-JARVIS/releases/download/v2.0.0/NITA_JARVIS_macOS.dmg" && open NITA_JARVIS_macOS.dmg',
    url: 'https://github.com/RealChadOfNITA/NITA-JARVIS/releases/download/v2.0.0/NITA_JARVIS_macOS.dmg',
    ctaLabel: 'DOWNLOAD .DMG',
    bullets: [
      'AVFoundation native camera capture',
      'caffeinate -dimsu wake-lock while armed',
      'Signed bundle entitlement workflow',
    ],
    icon: Apple,
  },
  {
    id: 'source',
    title: 'Python / Source',
    subtitle: 'Python 3.11+ · Open Source',
    metric: 'NITA_JARVIS_main.py',
    badge: 'HACK & CUSTOMIZE',
    command:
      'git clone https://github.com/RealChadOfNITA/NITA-JARVIS.git && cd NITA-JARVIS && pip install opencv-python requests customtkinter pillow && python NITA_JARVIS_main.py',
    url: 'https://github.com/RealChadOfNITA/NITA-JARVIS',
    ctaLabel: 'VIEW ON GITHUB',
    external: true,
    bullets: [
      'Tune MOTION_MIN_AREA & ARM_DELAY_SECONDS',
      'OpenCV + CustomTkinter + Pillow stack',
      'Zero hidden tokens — Edge Function auth',
    ],
    icon: Terminal,
  },
];

const REQUIREMENTS = [
  { spec: 'OS', win: 'Windows 10 / 11 (64-bit)', mac: 'macOS 12+ (Apple Silicon)', py: 'Windows / macOS / Linux' },
  { spec: 'Camera', win: '720p+ Built-in or USB', mac: '720p+ FaceTime / USB', py: 'OpenCV VideoCapture(0)' },
  { spec: 'Memory', win: '4 GB RAM min', mac: '4 GB RAM min', py: 'Python 3.11 + 4 GB RAM' },
  { spec: 'Alerts', win: 'Internet for Telegram push', mac: 'Internet for Telegram push', py: '50-frame RAM offline queue' },
];

/**
 * Alcheringa-inspired 3D Flip-to-Center Card Stage:
 * Outer slot elements handle responsive symmetric x/scale placement via
 * gsap.matchMedia(); inner card wrappers handle the 360-deg Y-axis flip
 * without conflicting CSS/GSAP transform overrides.
 */
export default function DeploymentFlipStage({ onGetStarted }) {
  const stageRef = useRef(null);
  const slotRefs = useRef({});
  const flipRefs = useRef({});
  const centerIndexRef = useRef(0);
  const isAnimatingRef = useRef(false);
  const activeTlRef = useRef(null);
  const metricsRef = useRef({ desktop: true, offsetX: 365, flankScale: 0.85 });

  const [centerIndex, setCenterIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [showReqs, setShowReqs] = useState(false);

  const applySlotPositions = (activeIdx) => {
    const { desktop, offsetX, flankScale } = metricsRef.current;
    if (!desktop) {
      PLATFORMS.forEach((p) => {
        const el = slotRefs.current[p.id];
        if (el) gsap.set(el, { clearProps: 'transform,x,scale,zIndex' });
      });
      return;
    }

    const leftIdx = (activeIdx + 2) % 3;
    PLATFORMS.forEach((p, idx) => {
      const el = slotRefs.current[p.id];
      if (!el) return;
      const isCenter = idx === activeIdx;
      const isLeft = idx === leftIdx;
      gsap.set(el, {
        x: isCenter ? 0 : isLeft ? -offsetX : offsetX,
        scale: isCenter ? 1 : flankScale,
        zIndex: isCenter ? 30 : 10,
        force3D: true,
      });
    });
  };

  // Mount-only responsive matchMedia: positions slots immediately without
  // reverting transforms between centerIndex updates.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      const updateMetrics = (desktop, offsetX, flankScale) => {
        metricsRef.current = { desktop, offsetX, flankScale };
        if (!isAnimatingRef.current) {
          applySlotPositions(centerIndexRef.current);
        }
      };

      mm.add('(min-width: 1280px)', () => updateMetrics(true, 365, 0.85));
      mm.add('(min-width: 1024px) and (max-width: 1279px)', () => updateMetrics(true, 305, 0.82));
      mm.add('(min-width: 768px) and (max-width: 1023px)', () => updateMetrics(true, 235, 0.78));
      mm.add('(max-width: 767px)', () => updateMetrics(false, 0, 1));

      return () => {
        activeTlRef.current?.kill();
        mm.revert();
      };
    },
    { scope: stageRef, dependencies: [] }
  );

  const selectPlatform = (nextIndex) => {
    const prevIndex = centerIndexRef.current;
    if (nextIndex === prevIndex || isAnimatingRef.current) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      centerIndexRef.current = nextIndex;
      setCenterIndex(nextIndex);
      applySlotPositions(nextIndex);
      return;
    }

    isAnimatingRef.current = true;

    const { desktop, offsetX, flankScale } = metricsRef.current;
    const incomingFlip = flipRefs.current[PLATFORMS[nextIndex].id];
    const nextLeft = (nextIndex + 2) % 3;

    activeTlRef.current?.kill();
    const tl = gsap.timeline({
      onComplete: () => {
        PLATFORMS.forEach((p, idx) => {
          const el = slotRefs.current[p.id];
          if (el && desktop) {
            gsap.set(el, { zIndex: idx === nextIndex ? 30 : 10 });
          }
        });
        if (incomingFlip) {
          gsap.set(incomingFlip, { rotationY: 0 });
        }
        activeTlRef.current = null;
        isAnimatingRef.current = false;
      },
    });
    activeTlRef.current = tl;

    if (desktop) {
      PLATFORMS.forEach((p, idx) => {
        const el = slotRefs.current[p.id];
        if (!el) return;
        const isIncoming = idx === nextIndex;
        const isOutgoing = idx === prevIndex;
        const isLeft = idx === nextLeft;

        gsap.set(el, {
          zIndex: isIncoming ? 40 : isOutgoing ? 20 : 10,
        });

        tl.to(
          el,
          {
            x: isIncoming ? 0 : isLeft ? -offsetX : offsetX,
            scale: isIncoming ? 1 : flankScale,
            duration: 0.72,
            ease: 'power3.inOut',
            force3D: true,
          },
          0
        );
      });
    }

    if (incomingFlip) {
      tl.fromTo(
        incomingFlip,
        { rotationY: 0 },
        {
          rotationY: 360,
          duration: 0.84,
          ease: 'power2.inOut',
          force3D: true,
        },
        0
      );
    }

    tl.call(
      () => {
        centerIndexRef.current = nextIndex;
        setCenterIndex(nextIndex);
      },
      null,
      0.34
    );
  };

  const activePlatform = PLATFORMS[centerIndex];

  const copyCommand = () => {
    navigator.clipboard?.writeText(activePlatform.command).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <section
      ref={stageRef}
      id="deploy"
      className="relative overflow-hidden border-t border-white/15 bg-black py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        {/* Header */}
        <div className="mb-10 text-center">
          <p className="font-mono-hud mb-3 text-xs font-bold tracking-[0.22em] text-[#c1ff00] uppercase">
            03 // DEPLOYMENT PACKAGE
          </p>
          <WaveHeading
            as="h2"
            waveColor="#c1ff00"
            className="mx-auto font-display text-4xl sm:text-5xl md:text-7xl uppercase leading-[0.95] text-[#faf3e0]"
          >
            ARM YOUR LAPTOP
          </WaveHeading>
          <p className="mx-auto mt-4 max-w-2xl font-sans text-base md:text-lg text-[#faf3e0]/75">
            Click either flanking card to flip it into center focus, grab your OS installer, and link
            your student account in under 3 minutes.
          </p>

          {/* Direct Selector Pills */}
          <div className="mt-6 inline-flex flex-wrap justify-center gap-2 rounded-full border border-white/20 bg-[#161616] p-1.5">
            {PLATFORMS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPlatform(idx)}
                className={`rounded-full px-4 py-2 font-display text-xs uppercase tracking-wider transition-colors ${
                  idx === centerIndex
                    ? 'bg-[#c1ff00] text-black'
                    : 'text-[#faf3e0]/75 hover:text-[#faf3e0]'
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>

        {/* 3D Perspective Stage */}
        <div className="pd-3d relative mx-auto my-8 flex flex-col items-center gap-6 md:h-[510px] md:justify-center">
          {PLATFORMS.map((platform, idx) => {
            const isCenter = idx === centerIndex;
            const Icon = platform.icon;

            return (
              <div
                key={platform.id}
                ref={(el) => {
                  slotRefs.current[platform.id] = el;
                }}
                role="button"
                tabIndex={isCenter ? -1 : 0}
                aria-label={isCenter ? `${platform.title} selected` : `Switch to ${platform.title}`}
                onClick={() => {
                  if (!isCenter) selectPlatform(idx);
                }}
                onKeyDown={(e) => {
                  if (!isCenter && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    selectPlatform(idx);
                  }
                }}
                className={`w-full max-w-[320px] lg:max-w-[360px] xl:max-w-[380px] md:absolute will-change-transform ${
                  isCenter ? 'cursor-default' : 'cursor-pointer opacity-95 hover:opacity-100'
                }`}
              >
                <div
                  ref={(el) => {
                    flipRefs.current[platform.id] = el;
                  }}
                  className="will-change-transform"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Layered multi-color stack tabs inspired by pd.alcheringa.co.in */}
                  <div className="mx-6 h-2.5 rounded-t-2xl bg-[#4461ff]" />
                  <div className="mx-3 h-2.5 rounded-t-2xl bg-[#00a65b]" />

                  <div
                    className={`flex min-h-[410px] flex-col justify-between rounded-3xl p-7 shadow-2xl transition-colors duration-300 ${
                      isCenter ? 'bg-[#c1ff00] text-black' : 'bg-[#ff16be] text-[#faf3e0]'
                    }`}
                  >
                    <div>
                      <div className="mb-5 flex items-center justify-between">
                        <span
                          className={`rounded-full px-3 py-1 font-mono-hud text-[10px] font-bold uppercase ${
                            isCenter ? 'bg-black text-[#c1ff00]' : 'bg-black text-[#faf3e0]'
                          }`}
                        >
                          {platform.badge}
                        </span>
                        <Icon size={26} strokeWidth={2.3} />
                      </div>

                      <h3 className="font-display text-3xl uppercase leading-none">
                        {platform.title}
                      </h3>
                      <p
                        className={`mt-2 font-mono-hud text-xs font-semibold ${
                          isCenter ? 'text-black/75' : 'text-[#faf3e0]/85'
                        }`}
                      >
                        {platform.subtitle}
                      </p>

                      <div
                        className={`mt-5 rounded-xl border px-3.5 py-2.5 font-mono-hud text-xs font-bold break-all ${
                          isCenter
                            ? 'border-black/25 bg-black/10 text-black'
                            : 'border-white/25 bg-black/25 text-[#faf3e0]'
                        }`}
                      >
                        {platform.metric}
                      </div>

                      <ul className="mt-5 space-y-2.5 font-sans text-sm font-medium">
                        {platform.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2">
                            <span className="font-bold">▸</span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-7 pt-2">
                      {isCenter ? (
                        <ShiftButton
                          variant="red"
                          size="md"
                          href={platform.url}
                          target={platform.external ? '_blank' : undefined}
                          rel={platform.external ? 'noopener noreferrer' : undefined}
                          download={!platform.external}
                        >
                          {platform.ctaLabel}
                        </ShiftButton>
                      ) : (
                        <span className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 font-display text-xs uppercase tracking-wider text-[#faf3e0]">
                          FLIP TO SELECT ↻
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Copyable CLI Bar + Collapsible Requirements */}
        <div className="mx-auto mt-10 max-w-4xl space-y-4">
          <div className="rounded-2xl border border-white/20 bg-[#161616] p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono-hud text-[11px] font-bold tracking-wider text-[#c1ff00] uppercase">
                QUICK TERMINAL SETUP ({activePlatform.title.toUpperCase()})
              </span>
              <button
                type="button"
                onClick={copyCommand}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black px-3 py-1.5 font-mono-hud text-[11px] font-bold text-[#faf3e0] transition-colors hover:border-[#c1ff00] hover:text-[#c1ff00]"
              >
                {copied ? <Check size={13} className="text-[#c1ff00]" /> : <Copy size={13} />}
                <span>{copied ? 'COPIED' : 'COPY'}</span>
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-black p-3.5 font-mono-hud text-xs text-[#faf3e0]/90">
              <code>{activePlatform.command}</code>
            </pre>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#101012] overflow-hidden">
            <button
              type="button"
              aria-expanded={showReqs}
              onClick={() => setShowReqs((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-4 font-display text-sm uppercase tracking-wider text-[#faf3e0] hover:text-[#c1ff00]"
            >
              <span>SYSTEM REQUIREMENTS & COMPATIBILITY</span>
              <ChevronDown
                size={18}
                className={`transition-transform duration-300 ${showReqs ? 'rotate-180 text-[#c1ff00]' : ''}`}
              />
            </button>

            {showReqs && (
              <div className="border-t border-white/10 overflow-x-auto">
                <table className="w-full text-left font-mono-hud text-xs">
                  <thead className="bg-black/60 text-[#c1ff00]">
                    <tr>
                      <th className="px-4 py-3">SPEC</th>
                      <th className="px-4 py-3">WINDOWS</th>
                      <th className="px-4 py-3">MACOS</th>
                      <th className="px-4 py-3">SOURCE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-[#faf3e0]/85">
                    {REQUIREMENTS.map((row) => (
                      <tr key={row.spec}>
                        <td className="px-4 py-3 font-bold text-[#faf3e0]">{row.spec}</td>
                        <td className="px-4 py-3">{row.win}</td>
                        <td className="px-4 py-3">{row.mac}</td>
                        <td className="px-4 py-3">{row.py}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="pt-4 text-center">
            <ShiftButton variant="pink" size="lg" onClick={onGetStarted}>
              CREATE STUDENT ACCOUNT FIRST
            </ShiftButton>
          </div>
        </div>
      </div>
    </section>
  );
}
