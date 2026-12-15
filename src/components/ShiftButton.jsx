import { useRef } from 'react';
import gsap from 'gsap';
import { ArrowUpRight } from 'lucide-react';

const VARIANTS = {
  pink: {
    pill: 'bg-[#ff16be] text-[#faf3e0] border-2 border-[#ff16be]',
    badge: 'bg-black text-[#faf3e0]',
  },
  lime: {
    pill: 'bg-[#c1ff00] text-black border-2 border-[#c1ff00]',
    badge: 'bg-black text-[#c1ff00]',
  },
  red: {
    pill: 'bg-[#ff2c2c] text-[#faf3e0] border-2 border-[#ff2c2c]',
    badge: 'bg-black text-[#faf3e0]',
  },
  black: {
    pill: 'bg-black text-[#faf3e0] border-2 border-black',
    badge: 'bg-[#faf3e0] text-black',
  },
  outline: {
    pill: 'bg-transparent text-[#faf3e0] border-2 border-[#faf3e0] hover:bg-[#faf3e0] hover:text-black',
    badge: 'bg-[#c1ff00] text-black',
  },
};

const SIZES = {
  sm: {
    pill: 'px-4 py-2 text-xs',
    badge: 'w-7 h-7',
    icon: 14,
  },
  md: {
    pill: 'px-6 py-3 text-sm',
    badge: 'w-9 h-9',
    icon: 16,
  },
  lg: {
    pill: 'px-7 py-3.5 text-sm md:text-base',
    badge: 'w-11 h-11',
    icon: 18,
  },
};

/**
 * Alcheringa-inspired Shift CTA Pill: pill slides left while circular arrow
 * badge slides right and rotates 45deg with elastic snap on hover/focus.
 */
export default function ShiftButton({
  children,
  variant = 'pink',
  size = 'md',
  href,
  download,
  target,
  rel,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  showBadge = true,
  ...props
}) {
  const rootRef = useRef(null);
  const pillRef = useRef(null);
  const badgeRef = useRef(null);

  const v = VARIANTS[variant] || VARIANTS.pink;
  const s = SIZES[size] || SIZES.md;

  const handleEnter = () => {
    if (disabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.to(pillRef.current, {
      x: -8,
      duration: 0.55,
      ease: 'elastic.out(1, 0.45)',
      overwrite: true,
    });
    if (badgeRef.current) {
      gsap.to(badgeRef.current, {
        x: 6,
        rotation: 45,
        scale: 1.08,
        duration: 0.6,
        ease: 'elastic.out(1, 0.45)',
        overwrite: true,
      });
    }
  };

  const handleLeave = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.to(pillRef.current, {
      x: 0,
      duration: 0.45,
      ease: 'elastic.out(1, 0.5)',
      overwrite: true,
    });
    if (badgeRef.current) {
      gsap.to(badgeRef.current, {
        x: 0,
        rotation: 0,
        scale: 1,
        duration: 0.45,
        ease: 'elastic.out(1, 0.5)',
        overwrite: true,
      });
    }
  };

  const content = (
    <>
      <span
        ref={pillRef}
        className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-display uppercase tracking-wider transition-colors duration-200 will-change-transform ${v.pill} ${s.pill}`}
      >
        {children}
      </span>
      {showBadge && (
        <span
          ref={badgeRef}
          aria-hidden="true"
          className={`inline-flex shrink-0 items-center justify-center rounded-full will-change-transform ${v.badge} ${s.badge}`}
        >
          <ArrowUpRight size={s.icon} strokeWidth={2.5} />
        </span>
      )}
    </>
  );

  const sharedClass = `group inline-flex items-center gap-1.5 select-none focus:outline-none ${
    disabled ? 'opacity-50 pointer-events-none' : ''
  } ${className}`;

  if (href) {
    return (
      <a
        ref={rootRef}
        href={href}
        download={download}
        target={target}
        rel={rel}
        onClick={onClick}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={handleEnter}
        onBlur={handleLeave}
        className={sharedClass}
        {...props}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      ref={rootRef}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onFocus={handleEnter}
      onBlur={handleLeave}
      className={sharedClass}
      {...props}
    >
      {content}
    </button>
  );
}
