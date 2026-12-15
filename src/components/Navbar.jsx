import { useRef, useState } from 'react';
import { Menu, X, ShieldCheck, LogOut, ArrowRight } from 'lucide-react';
import { gsap, useGSAP, ScrollTrigger } from '../lib/gsapSetup';
import ScrambleLabel from './ScrambleLabel';

const NAV_LINKS = [
  { label: 'SIMULATOR', href: '#simulator' },
  { label: 'MODULES', href: '#modules' },
  { label: 'DEPLOY', href: '#deploy' },
  { label: 'FAQ', href: '#faq' },
];

export default function Navbar({
  view,
  isAuthenticated,
  onNavigateHome,
  onOpenAuth,
  onOpenDashboard,
  onLogout,
}) {
  const headerRef = useRef(null);
  const ctaRef = useRef(null);
  const mobileDrawerRef = useRef(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header) return;

      // Auto-hide navbar on scroll down only when on the landing page
      if (view !== 'home') {
        gsap.set(header, { yPercent: 0 });
        return;
      }

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const st = ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
          if (mobileOpen) return;
          if (self.scroll() < 100) {
            gsap.to(header, { yPercent: 0, duration: 0.35, ease: 'power2.out', overwrite: true });
          } else if (self.direction === 1) {
            gsap.to(header, { yPercent: -100, duration: 0.4, ease: 'power2.in', overwrite: true });
          } else if (self.direction === -1) {
            gsap.to(header, { yPercent: 0, duration: 0.35, ease: 'power2.out', overwrite: true });
          }
        },
      });

      return () => st.kill();
    },
    { scope: headerRef, dependencies: [view, mobileOpen] }
  );

  // 3D Tilt on primary Navbar CTA (pd.alcheringa.co.in [data-tilt])
  const handleCtaMove = (e) => {
    const btn = ctaRef.current;
    if (!btn) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = btn.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;

    gsap.to(btn, {
      transformPerspective: 500,
      rotationX: -ny * 26,
      rotationY: nx * 20,
      scale: 1.08,
      duration: 0.25,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleCtaLeave = () => {
    const btn = ctaRef.current;
    if (!btn) return;
    gsap.to(btn, {
      rotationX: 0,
      rotationY: 0,
      scale: 1,
      duration: 0.6,
      ease: 'elastic.out(1, 0.5)',
      overwrite: 'auto',
    });
  };

  const scrollToSection = (href) => {
    setMobileOpen(false);
    if (view !== 'home') {
      onNavigateHome();
      setTimeout(() => {
        const target = document.querySelector(href);
        if (target) {
          gsap.to(window, { duration: 0.9, scrollTo: { y: target, offsetY: 72 }, ease: 'power3.inOut' });
        }
      }, 120);
      return;
    }

    const target = document.querySelector(href);
    if (target) {
      gsap.to(window, {
        duration: 0.9,
        scrollTo: { y: target, offsetY: 72 },
        ease: 'power3.inOut',
      });
    }
  };

  return (
    <>
      <header
        ref={headerRef}
        className="fixed top-0 left-0 right-0 z-50 h-[76px] md:h-[88px] bg-[#161616]/95 backdrop-blur-md border-b border-white/10"
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-5 md:px-10">
          {/* Brand Lockup */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigateHome();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group flex items-center gap-3 text-left focus:outline-none"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl border-2 border-[#c1ff00] bg-black text-[#c1ff00] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
              <ShieldCheck size={22} strokeWidth={2.5} />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-lg md:text-xl tracking-tight text-[#faf3e0]">
                NITA <span className="text-[#c1ff00]">JARVIS</span>
              </span>
              <span className="font-mono-hud mt-1 text-[9px] font-bold tracking-[0.22em] text-[#faf3e0]/60 uppercase">
                MARK-I HOSTEL SENTINEL
              </span>
            </span>
          </button>

          {/* Desktop Links */}
          {view === 'home' && (
            <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.href);
                  }}
                  className="font-display text-sm tracking-wider text-[#faf3e0] transition-colors hover:text-[#c1ff00]"
                >
                  <ScrambleLabel text={item.label} />
                </a>
              ))}
            </nav>
          )}

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="rounded-xl border border-white/25 px-4 py-2.5 font-display text-xs uppercase tracking-wider text-[#faf3e0] transition-colors hover:border-[#c1ff00] hover:text-[#c1ff00]"
                >
                  PORTAL
                </button>
                <button
                  ref={ctaRef}
                  type="button"
                  onClick={onLogout}
                  onMouseMove={handleCtaMove}
                  onMouseLeave={handleCtaLeave}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#ff16be] px-5 py-2.5 font-display text-xs uppercase tracking-wider text-[#faf3e0] will-change-transform"
                >
                  <LogOut size={14} />
                  <span>LOG OUT</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth(false)}
                  className="rounded-xl border border-white/25 px-4 py-2.5 font-display text-xs uppercase tracking-wider text-[#faf3e0] transition-colors hover:border-[#c1ff00] hover:text-[#c1ff00]"
                >
                  LOGIN
                </button>
                <button
                  ref={ctaRef}
                  type="button"
                  onClick={() => onOpenAuth(true)}
                  onMouseMove={handleCtaMove}
                  onMouseLeave={handleCtaLeave}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#ff16be] px-6 py-3 font-display text-xs md:text-sm uppercase tracking-wider text-[#faf3e0] will-change-transform"
                >
                  <span>REGISTER</span>
                  <ArrowRight size={15} strokeWidth={2.5} />
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="grid h-11 w-11 place-items-center rounded-xl border border-white/20 bg-black text-[#faf3e0] md:hidden"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile Overlay Menu */}
      <div
        ref={mobileDrawerRef}
        className={`fixed inset-0 z-40 flex flex-col justify-between bg-[#161616] px-6 pt-28 pb-10 transition-all duration-300 md:hidden ${
          mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="flex flex-col gap-5">
          {view === 'home' &&
            NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(item.href);
                }}
                className="font-display text-3xl uppercase tracking-tight text-[#faf3e0] hover:text-[#c1ff00]"
              >
                {item.label}
              </a>
            ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-white/15 pt-6">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenDashboard();
                }}
                className="w-full rounded-2xl bg-[#c1ff00] py-4 font-display text-base uppercase text-black"
              >
                STUDENT PORTAL
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="w-full rounded-2xl border-2 border-[#ff16be] py-4 font-display text-base uppercase text-[#ff16be]"
              >
                LOG OUT
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth(true);
                }}
                className="w-full rounded-2xl bg-[#ff16be] py-4 font-display text-base uppercase text-[#faf3e0]"
              >
                REGISTER ACCOUNT
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth(false);
                }}
                className="w-full rounded-2xl border-2 border-[#faf3e0] py-4 font-display text-base uppercase text-[#faf3e0]"
              >
                STUDENT LOGIN
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
