import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface GoldenSmokeOverlayProps {
  isLive: boolean;
}

export const GoldenSmokeOverlay: React.FC<GoldenSmokeOverlayProps> = ({ isLive }) => {
  const prefersReducedMotion = useReducedMotion();

  if (!isLive) {
    return null;
  }

  return (
    <motion.svg
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.9, ease: 'easeOut' }}
      viewBox="0 0 540 960"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-[25] mix-blend-screen"
    >
      <defs>
        <linearGradient id="smokeRibbonLeft" x1="0%" y1="0%" x2="100%" y2="85%">
          <stop offset="0%" stopColor="#FFF8C4" stopOpacity="0.58" />
          <stop offset="45%" stopColor="#F5B800" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#9C6F1C" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="smokeRibbonRight" x1="100%" y1="0%" x2="0%" y2="85%">
          <stop offset="0%" stopColor="#FFF8C4" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#F5B800" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#9C6F1C" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="smokeFilament" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFF8C4" stopOpacity="0.52" />
          <stop offset="60%" stopColor="#D4AF37" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </linearGradient>

        <filter id="smokeSoftMist" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id="smokeSilkyFold" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4.5" />
        </filter>
        <filter id="smokeWispEdge" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>

      {/* 1. UPPER-LEFT CURLING SMOKE RIBBON */}
      <motion.g
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [0, 8, -3, 0],
                y: [0, -14, -5, 0],
                rotate: [0, 2.2, -1.2, 0],
                opacity: [0.72, 0.94, 0.78, 0.72],
              }
        }
        transition={{ duration: 10.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '20px 260px' }}
      >
        <path
          d="M -25 185 C 32 190, 58 245, 22 292 C -8 332, 46 372, 16 420"
          fill="none"
          stroke="url(#smokeRibbonLeft)"
          strokeWidth="44"
          strokeLinecap="round"
          filter="url(#smokeSoftMist)"
        />
        <path
          d="M -16 175 C 28 192, 54 238, 28 282 C 6 318, 42 365, 14 405"
          fill="none"
          stroke="url(#smokeRibbonLeft)"
          strokeWidth="18"
          strokeLinecap="round"
          filter="url(#smokeSilkyFold)"
        />
        <path
          d="M -10 198 C 36 212, 48 258, 18 296 C -4 324, 30 356, 12 388"
          fill="none"
          stroke="url(#smokeFilament)"
          strokeWidth="3.2"
          strokeLinecap="round"
          filter="url(#smokeWispEdge)"
        />
      </motion.g>

      {/* 2. UPPER-RIGHT CURLING SMOKE RIBBON */}
      <motion.g
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [0, -9, 3, 0],
                y: [0, -12, 6, 0],
                rotate: [0, -2.5, 1.4, 0],
                opacity: [0.68, 0.92, 0.74, 0.68],
              }
        }
        transition={{ duration: 11.5, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
        style={{ transformOrigin: '520px 270px' }}
      >
        <path
          d="M 565 170 C 508 188, 486 244, 518 296 C 544 338, 492 380, 524 424"
          fill="none"
          stroke="url(#smokeRibbonRight)"
          strokeWidth="46"
          strokeLinecap="round"
          filter="url(#smokeSoftMist)"
        />
        <path
          d="M 556 184 C 506 202, 484 250, 514 298 C 538 336, 502 374, 526 410"
          fill="none"
          stroke="url(#smokeRibbonRight)"
          strokeWidth="17"
          strokeLinecap="round"
          filter="url(#smokeSilkyFold)"
        />
        <path
          d="M 548 196 C 502 216, 492 260, 520 302 C 538 330, 512 362, 528 392"
          fill="none"
          stroke="url(#smokeFilament)"
          strokeWidth="3"
          strokeLinecap="round"
          filter="url(#smokeWispEdge)"
        />
      </motion.g>

      {/* 3. LOWER-LEFT RISING PLUME (hugs left border so bottom tagline remains unobstructed) */}
      <motion.g
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [0, 7, -3, 0],
                y: [0, -18, -6, 0],
                scale: [1, 1.03, 0.98, 1],
                opacity: [0.72, 0.92, 0.78, 0.72],
              }
        }
        transition={{ duration: 12.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
        style={{ transformOrigin: '24px 720px' }}
      >
        <path
          d="M -26 865 C 22 830, 52 770, 26 706 C 2 652, 42 598, 12 548"
          fill="none"
          stroke="url(#smokeRibbonLeft)"
          strokeWidth="44"
          strokeLinecap="round"
          filter="url(#smokeSoftMist)"
        />
        <path
          d="M -16 852 C 24 818, 48 758, 22 704 C 0 662, 38 614, 14 564"
          fill="none"
          stroke="url(#smokeRibbonLeft)"
          strokeWidth="18"
          strokeLinecap="round"
          filter="url(#smokeSilkyFold)"
        />
        <path
          d="M -8 836 C 26 804, 40 752, 18 708 C -2 672, 28 628, 12 584"
          fill="none"
          stroke="url(#smokeFilament)"
          strokeWidth="3.2"
          strokeLinecap="round"
          filter="url(#smokeWispEdge)"
        />
      </motion.g>

      {/* 4. LOWER-RIGHT SWIRLING PLUME (hugs right border so bottom tagline remains unobstructed) */}
      <motion.g
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [0, -7, 3, 0],
                y: [0, -16, -4, 0],
                scale: [1, 1.04, 0.99, 1],
                opacity: [0.7, 0.9, 0.76, 0.7],
              }
        }
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        style={{ transformOrigin: '516px 790px' }}
      >
        <path
          d="M 564 905 C 516 876, 488 820, 514 762 C 538 714, 498 666, 528 618"
          fill="none"
          stroke="url(#smokeRibbonRight)"
          strokeWidth="44"
          strokeLinecap="round"
          filter="url(#smokeSoftMist)"
        />
        <path
          d="M 552 892 C 512 864, 490 814, 516 758 C 538 716, 504 678, 526 634"
          fill="none"
          stroke="url(#smokeRibbonRight)"
          strokeWidth="17"
          strokeLinecap="round"
          filter="url(#smokeSilkyFold)"
        />
        <path
          d="M 544 878 C 508 852, 496 806, 518 762 C 534 732, 508 694, 524 652"
          fill="none"
          stroke="url(#smokeFilament)"
          strokeWidth="3"
          strokeLinecap="round"
          filter="url(#smokeWispEdge)"
        />
      </motion.g>
    </motion.svg>
  );
};
