import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

/**
 * Custom halftone/vector Security Shield + Webcam Iris SVG centerpiece
 * layered behind the oversized NITA / JARVIS hero typography.
 */
export default function HeroShieldArtwork({ className = '' }) {
  const svgRef = useRef(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.to('.hero-reticle-outer', {
        rotation: 360,
        transformOrigin: '50% 50%',
        duration: 42,
        repeat: -1,
        ease: 'none',
      });

      gsap.to('.hero-reticle-inner', {
        rotation: -360,
        transformOrigin: '50% 50%',
        duration: 28,
        repeat: -1,
        ease: 'none',
      });

      gsap.to('.hero-iris-pulse', {
        scale: 1.08,
        opacity: 0.9,
        transformOrigin: '50% 50%',
        duration: 2.2,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
      });
    },
    { scope: svgRef }
  );

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 640 640"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <defs>
        <pattern
          id="shield-halftone"
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="4" cy="4" r="2.2" fill="#faf3e0" fillOpacity="0.22" />
          <circle cx="11" cy="11" r="1.4" fill="#c1ff00" fillOpacity="0.18" />
        </pattern>
        <radialGradient id="iris-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff16be" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#4461ff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ambient halftone backdrop disc */}
      <circle cx="320" cy="316" r="272" fill="url(#shield-halftone)" opacity="0.7" />
      <circle cx="320" cy="316" r="250" fill="url(#iris-core-glow)" />

      {/* Rotating outer targeting ring */}
      <g className="hero-reticle-outer">
        <circle
          cx="320"
          cy="316"
          r="268"
          stroke="#faf3e0"
          strokeOpacity="0.18"
          strokeWidth="1.5"
          strokeDasharray="6 14"
        />
        <circle
          cx="320"
          cy="316"
          r="242"
          stroke="#c1ff00"
          strokeOpacity="0.32"
          strokeWidth="2"
          strokeDasharray="36 18 8 18"
        />
      </g>

      {/* Shield Silhouette */}
      <path
        d="M320 74L514 148V304C514 432 429 524 320 564C211 524 126 432 126 304V148L320 74Z"
        fill="#0b0b0d"
        fillOpacity="0.88"
        stroke="#faf3e0"
        strokeOpacity="0.45"
        strokeWidth="3"
      />
      <path
        d="M320 96L492 162V302C492 414 417 498 320 536C223 498 148 414 148 302V162L320 96Z"
        fill="url(#shield-halftone)"
        stroke="#c1ff00"
        strokeOpacity="0.5"
        strokeWidth="1.5"
      />

      {/* Counter-rotating inner aperture ticks */}
      <g className="hero-reticle-inner">
        <circle
          cx="320"
          cy="308"
          r="138"
          stroke="#faf3e0"
          strokeOpacity="0.32"
          strokeWidth="2"
          strokeDasharray="12 10"
        />
        <circle
          cx="320"
          cy="308"
          r="112"
          stroke="#ff16be"
          strokeOpacity="0.65"
          strokeWidth="2.5"
          strokeDasharray="48 22"
        />
      </g>

      {/* Webcam Optical Iris */}
      <g className="hero-iris-pulse">
        <circle
          cx="320"
          cy="308"
          r="82"
          fill="#161616"
          stroke="#c1ff00"
          strokeWidth="3"
        />
        <circle cx="320" cy="308" r="52" fill="#000000" stroke="#faf3e0" strokeOpacity="0.35" strokeWidth="1.5" />
        <circle cx="320" cy="308" r="30" fill="#ff16be" fillOpacity="0.9" />
        <circle cx="320" cy="308" r="13" fill="#000000" />
        <circle cx="332" cy="296" r="5.5" fill="#c1ff00" />
      </g>

      {/* Corner registration crosshairs */}
      <path d="M96 124H120M96 124V148" stroke="#c1ff00" strokeWidth="2.5" />
      <path d="M544 124H520M544 124V148" stroke="#c1ff00" strokeWidth="2.5" />
      <path d="M96 508H120M96 508V484" stroke="#ff16be" strokeWidth="2.5" />
      <path d="M544 508H520M544 508V484" stroke="#ff16be" strokeWidth="2.5" />
    </svg>
  );
}
