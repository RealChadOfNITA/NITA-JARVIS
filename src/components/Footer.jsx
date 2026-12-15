import { ShieldCheck } from 'lucide-react';

function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export default function Footer({ onOpenAuth, onNavigateHome }) {
  return (
    <footer className="border-t border-white/25 bg-black text-[#f8e7d3]">
      <div className="mx-auto max-w-[1280px] px-5 py-14 md:px-10">
        {/* Top Brand + Quote */}
        <div className="flex flex-col justify-between gap-8 border-b border-white/15 pb-10 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border-2 border-[#c1ff00] bg-[#161616] text-[#c1ff00]">
              <ShieldCheck size={24} strokeWidth={2.5} />
            </span>
            <div>
              <div className="font-display text-2xl uppercase tracking-tight text-[#faf3e0]">
                NITA <span className="text-[#c1ff00]">JARVIS</span>
              </div>
              <div className="font-mono-hud text-[11px] tracking-widest text-[#f8e7d3]/65 uppercase">
                NIT AGARTALA · RNT · ARYABHATTA · GARGI HOSTELS
              </div>
            </div>
          </div>

          <a
            href="https://github.com/RealChadOfNITA/NITA-JARVIS"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2.5 self-start rounded-full border border-white/25 bg-[#161616] px-5 py-2.5 font-display text-xs uppercase tracking-wider text-[#faf3e0] transition-colors hover:border-[#c1ff00] hover:text-[#c1ff00]"
          >
            <GithubMark />
            <span>RealChadOfNITA / NITA-JARVIS</span>
          </a>
        </div>

        {/* Center Links + Sign-off */}
        <div className="grid grid-cols-1 gap-8 py-10 md:grid-cols-3">
          <div>
            <h3 className="font-display text-2xl tracking-wider text-[#faf3e0] uppercase mb-4">
              LINKS
            </h3>
            <ul className="space-y-2.5 font-sans text-sm">
              <li>
                <a
                  href="#simulator"
                  onClick={() => onNavigateHome?.()}
                  className="hover:text-[#c1ff00] transition-colors"
                >
                  Live Sentinel Simulator
                </a>
              </li>
              <li>
                <a
                  href="#modules"
                  onClick={() => onNavigateHome?.()}
                  className="hover:text-[#c1ff00] transition-colors"
                >
                  Mark-I Modules & Roadmap
                </a>
              </li>
              <li>
                <a
                  href="#deploy"
                  onClick={() => onNavigateHome?.()}
                  className="hover:text-[#c1ff00] transition-colors"
                >
                  Download Windows & macOS
                </a>
              </li>
              <li>
                <a
                  href="#faq"
                  onClick={() => onNavigateHome?.()}
                  className="hover:text-[#c1ff00] transition-colors"
                >
                  Privacy & FAQ
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-2xl tracking-wider text-[#faf3e0] uppercase mb-4">
              PORTAL
            </h3>
            <ul className="space-y-2.5 font-sans text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAuth?.(false)}
                  className="hover:text-[#c1ff00] transition-colors"
                >
                  Student Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAuth?.(true)}
                  className="hover:text-[#c1ff00] transition-colors"
                >
                  Create Hostel Account
                </button>
              </li>
              <li>
                <a
                  href="https://github.com/RealChadOfNITA/NITA-JARVIS/releases"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#c1ff00] transition-colors"
                >
                  GitHub Releases (v1.0.0)
                </a>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#161616] p-5">
            <p className="font-mono-hud text-[11px] font-bold tracking-widest text-[#ff16be] uppercase">
              STARK PROTOCOL SIGN-OFF
            </p>
            <p className="mt-2 font-sans text-sm italic leading-relaxed text-[#faf3e0]/90">
              “Sometimes you gotta run before you can walk.” — Tony Stark
            </p>
            <p className="mt-3 font-mono-hud text-[11px] text-[#f8e7d3]/60">
              Tip: Try the Konami Code (↑ ↑ ↓ ↓ ← → ← → B A)
            </p>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 font-mono-hud text-xs text-[#f8e7d3]/70 sm:flex-row">
          <span>© 2026 NITA JARVIS · SMART HOSTEL SECURITY</span>
          <span>OPENCV + SUPABASE + TELEGRAM</span>
        </div>
      </div>
    </footer>
  );
}
