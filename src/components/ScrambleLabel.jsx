import { useEffect, useRef } from 'react';
import { gsap, useGSAP } from '../lib/gsapSetup';

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?#';

/**
 * Width-locked ScrambleText label that prevents layout jitter during GSAP scramble.
 */
export default function ScrambleLabel({
  text,
  className = '',
  scrambleOnMount = false,
  duration = 0.65,
  delay = 0,
}) {
  const elRef = useRef(null);

  useEffect(() => {
    const lockWidth = () => {
      const el = elRef.current;
      if (!el) return;
      el.style.minWidth = 'auto';
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        el.style.minWidth = `${Math.ceil(rect.width)}px`;
      }
    };

    lockWidth();
    if (document.fonts?.ready) {
      document.fonts.ready.then(lockWidth);
    }
    window.addEventListener('resize', lockWidth);
    return () => window.removeEventListener('resize', lockWidth);
  }, [text]);

  useGSAP(
    () => {
      if (!scrambleOnMount || !elRef.current) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.to(elRef.current, {
        duration: Math.max(duration, 0.9),
        delay,
        scrambleText: {
          text,
          chars: SCRAMBLE_CHARS,
          revealDelay: 0.2,
          speed: 0.7,
        },
      });
    },
    { scope: elRef, dependencies: [text, scrambleOnMount] }
  );

  const handleEnter = () => {
    if (!elRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.to(elRef.current, {
      duration,
      scrambleText: {
        text,
        chars: SCRAMBLE_CHARS,
        revealDelay: 0.12,
        speed: 0.85,
      },
      overwrite: true,
    });
  };

  return (
    <span
      ref={elRef}
      onMouseEnter={handleEnter}
      onFocus={handleEnter}
      className={`inline-block text-center whitespace-nowrap ${className}`}
    >
      {text}
    </span>
  );
}
