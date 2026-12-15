import { useRef } from 'react';
import { ShieldAlert, Terminal } from 'lucide-react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import HeroShieldArtwork from './HeroShieldArtwork';
import ScrambleLabel from './ScrambleLabel';
import ShiftButton from './ShiftButton';

export default function HeroSection({ onGetStarted, onOpenSimulator }) {
  const heroRef = useRef(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.from('.hero-stagger', {
        y: 28,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    },
    { scope: heroRef }
  );

  return (
    <section
      ref={heroRef}
      id="home"
      className="relative flex min-h-svh flex-col justify-between overflow-hidden bg-black pt-22 pb-6 md:pt-26 md:pb-8"
    >
      {/* Subtle halftone dot texture */}
      <div className="halftone-grid pointer-events-none absolute inset-0 opacity-45" />

      {/* Top metadata bar */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 md:px-10">
        <div className="hero-stagger inline-flex items-center gap-2.5 rounded-full border border-[#c1ff00]/40 bg-[#161616] px-4 py-1.5">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#c1ff00]" />
          <span className="font-mono-hud text-[11px] font-bold tracking-widest text-[#c1ff00] uppercase">
            MARK-I SENTINEL · ONLINE
          </span>
        </div>

        <div className="hero-stagger hidden sm:flex items-center gap-4 font-mono-hud text-[11px] tracking-wider text-[#faf3e0]/70 uppercase">
          <span>NIT AGARTALA HOSTELS</span>
          <span className="text-[#ff16be]">●</span>
          <span>OPENCV MOG2 + TELEGRAM</span>
        </div>
      </div>

      {/* Central Poster Stage: Halftone Shield behind Giant Overlapping Display Title */}
      <div className="relative z-10 mx-auto my-auto flex w-full max-w-[1440px] flex-col items-center justify-center px-4 py-4 md:py-2">
        <div className="relative flex w-full items-center justify-center">
          <HeroShieldArtwork className="w-[270px] sm:w-[350px] md:w-[400px] lg:w-[450px] opacity-85" />

          <h1 className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center text-center font-display uppercase leading-[0.84] tracking-[-0.03em] text-[#faf3e0] drop-shadow-[0_12px_40px_rgba(0,0,0,0.9)]">
            <span className="text-[clamp(42px,9vw,104px)] text-[#c1ff00]">
              <ScrambleLabel text="NITA" scrambleOnMount duration={0.95} />
            </span>
            <span className="text-[clamp(54px,13vw,176px)]">
              <ScrambleLabel text="JARVIS" scrambleOnMount duration={1.25} delay={0.12} />
            </span>
          </h1>
        </div>

        <p className="hero-stagger mt-3 max-w-2xl text-center font-sans text-sm font-medium leading-relaxed text-[#faf3e0]/85 sm:text-base md:text-lg">
          Turn your hostel laptop into a <span className="font-bold text-[#c1ff00]">Stark-inspired room sentinel</span>.
          Local OpenCV motion detection, doorway ROI targeting, and 5-photo Telegram alerts —{' '}
          <span className="underline decoration-[#ff16be] decoration-2 underline-offset-4">
            zero cloud video, zero fees
          </span>.
        </p>
      </div>

      {/* Bottom CTA Anchor + Flanking Badges */}
      <div className="hero-stagger relative z-20 mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-6 px-5 md:flex-row md:px-10">
        <div className="hidden lg:flex items-center gap-3 rounded-2xl border border-white/15 bg-[#161616] px-4 py-3">
          <ShieldAlert size={18} className="text-[#c1ff00]" />
          <div className="font-mono-hud text-[11px] leading-tight text-[#faf3e0]/80">
            <div className="font-bold text-[#faf3e0]">RNT · ARYABHATTA · GARGI</div>
            <div className="text-[#faf3e0]/55">RAM-ONLY CAPTURE QUEUE</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <ShiftButton variant="pink" size="lg" onClick={onGetStarted}>
            INITIALIZE SENTINEL
          </ShiftButton>
          <ShiftButton variant="outline" size="lg" onClick={onOpenSimulator} showBadge={false}>
            LIVE SIMULATOR ↓
          </ShiftButton>
        </div>

        <div className="hidden lg:flex items-center gap-3 rounded-2xl border border-white/15 bg-[#161616] px-4 py-3">
          <Terminal size={18} className="text-[#ff16be]" />
          <div className="font-mono-hud text-[11px] leading-tight text-[#faf3e0]/80">
            <div className="font-bold text-[#faf3e0]">"AT YOUR SERVICE, SIR."</div>
            <div className="text-[#faf3e0]/55">20S EXIT COUNTDOWN · 5-SHOT BURST</div>
          </div>
        </div>
      </div>
    </section>
  );
}
