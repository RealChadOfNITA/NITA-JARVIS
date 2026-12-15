import { useRef } from 'react';
import { gsap, useGSAP, SplitText } from '../lib/gsapSetup';

/**
 * Alcheringa-inspired Wave Heading: splits text into words/chars via SplitText,
 * pops characters in on scroll entry, and ripples vertically on hover.
 */
export default function WaveHeading({
  as: Tag = 'h2',
  children,
  className = '',
  waveColor,
  ...props
}) {
  const headingRef = useRef(null);
  const charsRef = useRef([]);

  useGSAP(
    () => {
      const el = headingRef.current;
      if (!el) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const split = new SplitText(el, { type: 'words,chars' });
      charsRef.current = split.chars;

      gsap.set(split.chars, {
        yPercent: 115,
        rotation: 8,
        opacity: 0,
        display: 'inline-block',
      });

      gsap.to(split.chars, {
        yPercent: 0,
        rotation: 0,
        opacity: 1,
        duration: 0.7,
        ease: 'back.out(2)',
        stagger: 0.028,
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true,
        },
      });

      return () => {
        split.revert();
      };
    },
    { scope: headingRef }
  );

  const triggerRipple = () => {
    if (!charsRef.current.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.fromTo(
      charsRef.current,
      { y: 0 },
      {
        y: -10,
        duration: 0.24,
        stagger: 0.032,
        ease: 'power2.out',
        yoyo: true,
        repeat: 1,
        overwrite: 'auto',
        color: waveColor || undefined,
      }
    );
  };

  return (
    <Tag
      ref={headingRef}
      onMouseEnter={triggerRipple}
      className={`overflow-hidden ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
