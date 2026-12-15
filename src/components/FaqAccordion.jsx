import { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import WaveHeading from './WaveHeading';

const FAQS = [
  {
    q: 'Are webcam frames uploaded or stored on any cloud server?',
    a: 'No. OpenCV background subtraction runs 100% locally on your laptop. When motion triggers, 5 JPEG frames are held strictly in RAM and pushed to your private Telegram chat via our Supabase Edge Function — nothing is written to disk or stored in a cloud video bucket.',
  },
  {
    q: 'Will my ceiling fan or hostel room light flickering trigger false alerts?',
    a: 'You can drag a custom Doorway ROI box so ceiling fans and windows are excluded completely. On top of that, NITA JARVIS automatically ignores any frame where more than 60% of pixels shift simultaneously (LIGHT_CHANGE_FRACTION = 0.6), preventing light-switch false alarms.',
  },
  {
    q: 'How do I get out of my room after clicking Start Monitoring?',
    a: 'NITA JARVIS gives you a built-in 20-second arming countdown (with audio cues in the final 3 seconds on Windows) so you can lock your door and walk away before detection goes live.',
  },
  {
    q: 'What happens if my hostel Wi-Fi drops briefly during an alert?',
    a: 'Captured photos stay safe in an in-memory queue (up to 50 frames) and automatically retry delivery with exponential backoff (5s up to 60s) as soon as connectivity returns.',
  },
  {
    q: 'Why do I link Telegram using a temporary link from the Student Portal?',
    a: 'Bot tokens stay securely on the Supabase backend — never inside the desktop binary. Generating a one-time 10-minute bot link binds your Telegram chat ID to your authenticated NIT Agartala student account.',
  },
  {
    q: 'Does my laptop go to sleep while monitoring my room?',
    a: 'No. While armed, NITA JARVIS engages Windows SetThreadExecutionState on Windows and macOS caffeinate -dimsu on Apple Silicon so your system stays awake and watching.',
  },
];

/**
 * Alcheringa-inspired stacked pill FAQ accordion with one-at-a-time expansion.
 */
export default function FaqAccordion() {
  const containerRef = useRef(null);
  const [openIndex, setOpenIndex] = useState(0);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.from('.faq-pill-item', {
        y: 30,
        opacity: 0,
        duration: 0.55,
        stagger: 0.07,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 85%',
          once: true,
        },
      });
    },
    { scope: containerRef }
  );

  return (
    <section id="faq" className="border-t border-white/15 bg-black py-20 md:py-28">
      <div ref={containerRef} className="mx-auto max-w-[1160px] px-5 md:px-10">
        <div className="mb-12 text-center">
          <p className="font-mono-hud mb-3 text-xs font-bold tracking-[0.22em] text-[#ff16be] uppercase">
            04 // BRIEFING & PRIVACY
          </p>
          <WaveHeading
            as="h2"
            waveColor="#ff16be"
            className="mx-auto font-display text-4xl sm:text-5xl md:text-7xl uppercase leading-none text-[#faf3e0]"
          >
            GOT ANY QUESTIONS
          </WaveHeading>
        </div>

        <div className="space-y-4">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className={`faq-pill-item rounded-3xl border-2 transition-colors duration-300 ${
                  isOpen
                    ? 'border-[#c1ff00] bg-[#1a1023]'
                    : 'border-white/15 bg-[#140d1a] hover:border-[#ff16be]/70'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left sm:px-8 sm:py-6"
                >
                  <span className="font-sans text-base font-bold text-[#faf3e0] sm:text-lg md:text-xl">
                    {item.q}
                  </span>
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition-all duration-300 ${
                      isOpen
                        ? 'rotate-180 bg-[#c1ff00] text-black'
                        : 'bg-white/10 text-[#faf3e0]'
                    }`}
                  >
                    <ChevronDown size={18} strokeWidth={2.5} />
                  </span>
                </button>

                <div
                  className={`grid transition-all duration-300 ease-out ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="border-t border-white/10 px-6 pt-4 pb-6 font-sans text-sm leading-relaxed text-[#f8e7d3]/85 sm:px-8 sm:text-base">
                      {item.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
