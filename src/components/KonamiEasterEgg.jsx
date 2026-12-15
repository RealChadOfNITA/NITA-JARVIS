import { useEffect, useRef, useState } from 'react';
import { X, Zap } from 'lucide-react';

const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA',
];

export function KonamiEasterEgg() {
  const sequenceRef = useRef([]);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      const next = [...sequenceRef.current.slice(-9), e.code];
      sequenceRef.current = next;
      if (next.length === KONAMI.length && next.every((k, i) => k === KONAMI[i])) {
        setShowModal(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  if (!showModal) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="jarvis-modal-title"
      onClick={() => setShowModal(false)}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-5 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl border-2 border-[#c1ff00] bg-[#161616] p-8 text-center shadow-2xl"
      >
        <button
          type="button"
          onClick={() => setShowModal(false)}
          aria-label="Dismiss House Party Protocol"
          className="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black text-[#faf3e0] hover:border-[#ff16be] hover:text-[#ff16be]"
        >
          <X size={16} />
        </button>

        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#c1ff00] text-black">
          <Zap size={28} strokeWidth={2.5} />
        </div>

        <h2
          id="jarvis-modal-title"
          className="font-display text-3xl uppercase tracking-tight text-[#faf3e0]"
        >
          J.A.R.V.I.S. MODE
        </h2>
        <p className="font-mono-hud mt-1 text-xs font-bold tracking-widest text-[#ff16be] uppercase">
          HOUSE PARTY PROTOCOL INITIATED
        </p>

        <p className="mt-5 font-sans text-sm leading-relaxed text-[#faf3e0]/85">
          “For you, sir, always.” All hostel sentinels armed, doorway ROI locked, and Telegram relay
          standing by.
        </p>

        <div className="mt-6 rounded-xl border border-white/15 bg-black px-4 py-2.5 font-mono-hud text-[11px] text-[#c1ff00]">
          KONAMI UNLOCK: ↑ ↑ ↓ ↓ ← → ← → B A
        </div>
      </div>
    </div>
  );
}
