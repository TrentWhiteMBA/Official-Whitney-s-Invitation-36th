import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Eye, RotateCcw, Search, Sparkles } from 'lucide-react';
import { GoldenSmokeOverlay } from './GoldenSmokeOverlay';
import { MusicCircleButton, type SoundtrackTrackMode } from './MusicCircleButton';

interface AnimatedFlyerProps {
  isLive: boolean;
  onActivateLive: () => void;
  onResetStatic: () => void;
  onOpenRsvp: () => void;
  clueLensActive: boolean;
  onToggleClueLens: () => void;
  showOriginal: boolean;
  onToggleOriginal: () => void;
  isPlaying: boolean;
  trackMode: SoundtrackTrackMode;
  needsAudioUnlock: boolean;
  onToggleMusic: () => void;
}

const CLUE_HOTSPOTS = [
  {
    id: 'sabotage',
    code: 'A',
    x: 22,
    y: 41,
    label: 'Exhibit A · Botched Sabotage',
    detail: 'A tampered drink before the toast.',
  },
  {
    id: 'grant',
    code: 'B',
    x: 50,
    y: 52,
    label: 'Exhibit B · $50,000 Grant',
    detail: 'The $50,000 Teaching MVP grant is at stake tonight.',
  },
  {
    id: 'suspects',
    code: 'C',
    x: 82,
    y: 72,
    label: 'Exhibit C · 15 Suspects',
    detail: '15 Prime Suspects & 20 Investigators — spot who is wearing yellow at Ida Claire.',
  },
] as const;

export const AnimatedFlyer: React.FC<AnimatedFlyerProps> = ({
  isLive,
  onActivateLive,
  onResetStatic,
  onOpenRsvp,
  clueLensActive,
  onToggleClueLens,
  showOriginal,
  onToggleOriginal,
  isPlaying,
  trackMode,
  needsAudioUnlock,
  onToggleMusic,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [pointer, setPointer] = useState({ x: 50, y: 50, active: false });
  const [selectedClueId, setSelectedClueId] = useState<string>('sabotage');
  const [imgFailed, setImgFailed] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isLive) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    setPointer({ x: px, y: py, active: true });

    if (clueLensActive) {
      const hovered = CLUE_HOTSPOTS.find(
        (c) => Math.hypot(c.x - px, c.y - py) < 18
      );
      if (hovered) {
        setSelectedClueId(hovered.id);
      }
    }

    if (!prefersReducedMotion) {
      const rx = ((py - 50) / 50) * -4.2;
      const ry = ((px - 50) / 50) * 4.2;
      setTilt({ rotateX: rx, rotateY: ry });
    }
  };

  const handleMouseLeave = () => {
    setPointer((prev) => ({ ...prev, active: false }));
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const handleFlyerInteraction = () => {
    if (!isLive) {
      onActivateLive();
    }
  };

  const activeClue =
    isLive && clueLensActive
      ? CLUE_HOTSPOTS.find((c) => c.id === selectedClueId) ?? CLUE_HOTSPOTS[0]
      : null;

  return (
    <div className="flex flex-col items-center w-full">
      {/* Perspective wrapper */}
      <div
        className="relative w-full max-w-[420px] mx-auto"
        style={{ perspective: '1200px' }}
      >
        {/* Warm golden halo behind flyer */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-6 rounded-[36px] bg-radial from-[#F5B800]/24 via-[#0D2B22]/25 to-transparent blur-2xl transition-opacity duration-700 ${
            isLive ? 'opacity-100' : 'opacity-45'
          }`}
        />

        <motion.div
          ref={cardRef}
          role={!isLive ? 'button' : undefined}
          tabIndex={!isLive ? 0 : undefined}
          aria-label={!isLive ? 'Click or tap flyer to go live' : undefined}
          onClick={handleFlyerInteraction}
          onKeyDown={(e) => {
            if (!isLive && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onActivateLive();
            }
          }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          animate={{
            rotateX: isLive ? tilt.rotateX : 0,
            rotateY: isLive ? tilt.rotateY : 0,
          }}
          transition={{
            rotateX: { type: 'spring', stiffness: 180, damping: 22 },
            rotateY: { type: 'spring', stiffness: 180, damping: 22 },
          }}
          style={{ transformStyle: 'preserve-3d' }}
          className={`relative w-full aspect-[9/16] rounded-[18px] overflow-hidden bg-[#060908] shadow-[0_28px_70px_rgba(0,0,0,0.85),0_0_0_1px_rgba(212,175,55,0.34)] select-none ${
            !isLive ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]' : ''
          }`}
        >
          {/* Original Static Flyer Comparison Layer */}
          {showOriginal ? (
            <div className="relative w-full h-full bg-[#060908]">
              {!imgFailed ? (
                <img
                  src="/assets/aistudio/image_595cdeb4.jpeg"
                  alt="Original 36 Candles & A Cold Case Birthday Mystery Flyer"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-[#0D2B22] to-[#060908]">
                  <Sparkles className="w-8 h-8 text-[#F5B800] mb-3" />
                  <p className="font-display text-xl text-[#FFF8C4]">
                    36 Candles &amp; A Cold Case
                  </p>
                  <p className="text-sm text-[#D8CFAF] mt-2">
                    Original flyer preview unavailable. Switch back to Live Animation.
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Flyer Stage: Deep black outer border framing rich Emerald-Noir interior */
            <div className="relative w-full h-full flex flex-col justify-between overflow-hidden bg-[#030504]">
              {/* Inner Emerald-Noir Stage inside the Gold Frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[3.4%_4.2%] rounded-[4px] bg-[radial-gradient(ellipse_at_50%_42%,#0F352A_0%,#0B281F_48%,#071A14_82%,#040F0B_100%)] shadow-[inset_0_0_46px_rgba(0,0,0,0.75)]"
              />
              {/* Subtle Noir Vignette along bottom edge inside frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[24%] z-[5] bg-gradient-to-t from-[#030504]/85 via-[#030504]/30 to-transparent"
              />
              {/* Always-active ambient gold stardust speckles across the flyer */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[4] opacity-90"
                style={{
                  backgroundImage:
                    'radial-gradient(1.2px 1.2px at 8% 5%, #FFF8C4, transparent), radial-gradient(1.2px 1.2px at 92% 7%, #F5B800, transparent), radial-gradient(1.4px 1.4px at 3% 45%, #FFF8C4, transparent), radial-gradient(1.2px 1.2px at 97% 52%, #FFF8C4, transparent), radial-gradient(1.4px 1.4px at 14% 96%, #F5B800, transparent), radial-gradient(1.2px 1.2px at 84% 95%, #FFF8C4, transparent)',
                }}
              />

              {/* Always-twinkling Gold Dust Motes floating around the flyer & apple */}
              <div aria-hidden="true" className="stardust-dot z-10" style={{ top: '7%', left: '10%', animationDelay: '0.3s' }} />
              <div aria-hidden="true" className="stardust-dot z-10" style={{ top: '12%', right: '9%', animationDelay: '1.1s' }} />
              <div aria-hidden="true" className="stardust-dot z-10" style={{ top: '24%', left: '34%', animationDelay: '0.5s' }} />
              <div aria-hidden="true" className="stardust-dot z-10" style={{ top: '23%', right: '32%', animationDelay: '1.4s' }} />
              <div aria-hidden="true" className="stardust-dot z-10" style={{ top: '34%', left: '3%', animationDelay: '1.8s' }} />
              <div aria-hidden="true" className="stardust-dot z-10" style={{ top: '64%', right: '3%', animationDelay: '0.7s' }} />
              <div aria-hidden="true" className="stardust-dot z-10" style={{ bottom: '12%', left: '4%', animationDelay: '1.5s' }} />
              <div aria-hidden="true" className="stardust-dot z-10" style={{ bottom: '8%', right: '6%', animationDelay: '2.4s' }} />

              {/* Live Ambient Smoke & Starbursts */}
              {isLive && (
                <>
                  {/* Soft ambient edge glow plumes */}
                  <motion.div
                    aria-hidden="true"
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            y: [0, -18, 0],
                            opacity: [0.34, 0.58, 0.34],
                            scale: [1, 1.06, 1],
                          }
                    }
                    transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -left-16 top-[18%] w-44 h-64 rounded-full bg-radial from-[#F5B800]/30 via-[#D4AF37]/10 to-transparent blur-xl"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            y: [0, 16, 0],
                            opacity: [0.3, 0.52, 0.3],
                            scale: [1, 1.08, 1],
                          }
                    }
                    transition={{ duration: 10.5, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
                    className="pointer-events-none absolute -right-16 top-[22%] w-44 h-64 rounded-full bg-radial from-[#F5B800]/28 via-[#D4AF37]/10 to-transparent blur-xl"
                  />

                  {/* Silky Golden Smoke Tendrils drifting OVER the flyer frame and edges */}
                  <GoldenSmokeOverlay isLive={isLive} />

                  {/* Rotating 4-Point Starburst Glints */}
                  <div aria-hidden="true" className="starburst-glint z-20" style={{ top: '2.5%', left: '34%', animationDelay: '0s' }} />
                  <div aria-hidden="true" className="starburst-glint z-20" style={{ top: '2.5%', right: '18%', animationDelay: '1.2s' }} />
                  <div aria-hidden="true" className="starburst-glint z-20" style={{ bottom: '2.5%', left: '46%', animationDelay: '2.1s' }} />
                  <div aria-hidden="true" className="starburst-glint z-20" style={{ bottom: '20%', right: '11%', animationDelay: '0.7s' }} />

                  {/* Interactive Specular Foil Glare following pointer */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300"
                    style={{
                      opacity: pointer.active ? 0.38 : 0.14,
                      background: `radial-gradient(circle 220px at ${pointer.x}% ${pointer.y}%, rgba(255, 248, 196, 0.28), transparent 72%)`,
                    }}
                  />
                </>
              )}

              {/* Ornate Art-Deco + Baroque 24k Gold Double Frame SVG */}
              <svg
                viewBox="0 0 540 960"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full z-20"
              >
                <defs>
                  <linearGradient id="goldBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFF8C4" />
                    <stop offset="32%" stopColor="#F5B800" />
                    <stop offset="62%" stopColor="#FFF8C4" />
                    <stop offset="100%" stopColor="#D4AF37" />
                  </linearGradient>
                  <filter id="softGoldGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="2.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <rect
                  x="22"
                  y="24"
                  width="496"
                  height="912"
                  rx="6"
                  fill="none"
                  stroke="url(#goldBorderGrad)"
                  strokeWidth="2.5"
                />

                <rect
                  x="32"
                  y="34"
                  width="476"
                  height="892"
                  rx="3"
                  fill="none"
                  stroke="url(#goldBorderGrad)"
                  strokeWidth="1.25"
                  strokeOpacity="0.88"
                />

                {/* Top Center Crest Ornament */}
                <g
                  stroke="url(#goldBorderGrad)"
                  strokeWidth="1.8"
                  fill="none"
                  filter="url(#softGoldGlow)"
                >
                  <path d="M 184 56 Q 228 56 250 45 Q 262 39 270 33 Q 278 39 290 45 Q 312 56 356 56" />
                  <path d="M 222 57 C 229 44, 245 46, 243 57 C 241 64, 230 63, 232 55" />
                  <path d="M 318 57 C 311 44, 295 46, 297 57 C 299 64, 310 63, 308 55" />
                  <circle cx="270" cy="49" r="3.6" fill="#FFF8C4" />
                  <circle cx="256" cy="54" r="1.8" fill="#F5B800" />
                  <circle cx="284" cy="54" r="1.8" fill="#F5B800" />
                </g>

                {/* Blended Art-Deco + Baroque Corner Flourishes */}
                <defs>
                  <g id="baroqueCornerScroll">
                    <path
                      d="M 22 24 L 45 47 L 34 39 L 22 24 Z"
                      fill="url(#goldBorderGrad)"
                    />
                    <path
                      d="M 22 86 C 22 46, 44 24, 86 24"
                      fill="none"
                      stroke="url(#goldBorderGrad)"
                      strokeWidth="2.2"
                    />
                    <path
                      d="M 36 68 C 38 46, 56 36, 70 43 C 78 47, 76 57, 68 57 C 61 57, 60 49, 66 47"
                      fill="none"
                      stroke="url(#goldBorderGrad)"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 26 76 C 38 72, 46 62, 40 53 M 76 28 C 72 40, 62 46, 53 40"
                      fill="none"
                      stroke="url(#goldBorderGrad)"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </g>
                </defs>

                <use href="#baroqueCornerScroll" />
                <use href="#baroqueCornerScroll" transform="translate(540, 0) scale(-1, 1)" />
                <use href="#baroqueCornerScroll" transform="translate(0, 960) scale(1, -1)" />
                <use href="#baroqueCornerScroll" transform="translate(540, 960) scale(-1, -1)" />

                <g className="animate-gold-pulse">
                  <circle cx="182" cy="24" r="2.2" fill="#FFF8C4" filter="url(#softGoldGlow)" />
                  <circle cx="436" cy="24" r="2.6" fill="#FFF8C4" filter="url(#softGoldGlow)" />
                  <circle cx="252" cy="936" r="2.4" fill="#FFF8C4" filter="url(#softGoldGlow)" />
                </g>
              </svg>

              {/* TOP SECTION: 36 CANDLES & A COLD CASE + SMALL CIRCLE MUSIC PLAYER ABOVE APPLE BORDER */}
              <div className="relative z-[35] pt-6 sm:pt-7 px-5 sm:px-7 text-center flex flex-col items-center">
                <div className="flex items-center justify-center gap-1.5 sm:gap-2.5">
                  <div className="relative shrink-0">
                    <span className="font-display font-black text-[3.3rem] sm:text-[3.9rem] tracking-tight gold-foil-text block leading-[1.06] py-0.5 px-1.5">
                      36
                    </span>
                    <span
                      aria-hidden="true"
                      className="font-display font-black text-[3.3rem] sm:text-[3.9rem] tracking-tight gold-shimmer-overlay absolute inset-0 pointer-events-none leading-[1.06] py-0.5 px-1.5"
                    >
                      36
                    </span>
                  </div>

                  <div className="flex flex-col items-stretch text-left">
                    <div className="relative">
                      <span className="font-display font-extrabold text-[1.82rem] sm:text-[2.22rem] tracking-[0.03em] gold-foil-text block leading-[1.02] py-0.5 px-0.5">
                        CANDLES
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-display font-extrabold text-[1.82rem] sm:text-[2.22rem] tracking-[0.03em] gold-shimmer-overlay absolute inset-0 pointer-events-none leading-[1.02] py-0.5 px-0.5"
                      >
                        CANDLES
                      </span>
                    </div>
                    <div className="mt-1 flex flex-col gap-[2px]">
                      <div className="relative overflow-hidden h-[5px] w-full bg-gradient-to-r from-[#A87A20] via-[#FFF8C4] to-[#F5B800] shadow-[0_1px_6px_rgba(245,184,0,0.45)]">
                        <span className="badge-sheen-sweep absolute inset-y-0 w-10 bg-white/80 blur-[2px]" />
                      </div>
                      <div className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-[#F5B800]" />
                    </div>
                  </div>
                </div>

                <div className="relative -mt-1">
                  <span className="font-display font-extrabold text-[1.68rem] sm:text-[2.08rem] tracking-[0.04em] gold-foil-text block leading-[1.08] px-1">
                    &amp; A COLD CASE
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-display font-extrabold text-[1.68rem] sm:text-[2.08rem] tracking-[0.04em] gold-shimmer-overlay absolute inset-0 pointer-events-none leading-[1.08] px-1"
                  >
                    &amp; A COLD CASE
                  </span>
                </div>

                {/* Small Circle Music Player Icon staged directly above the Golden Apple border */}
                <div className="relative z-40 mt-2">
                  <MusicCircleButton
                    isPlaying={isPlaying}
                    trackMode={trackMode}
                    needsUnlock={needsAudioUnlock}
                    onToggle={onToggleMusic}
                  />
                </div>
              </div>

              {/* MIDDLE SECTION: CREAM PARCHMENT BANNER + ALWAYS-ANIMATED GOLDEN APPLE + MAGNIFYING GLASS */}
              <div className="relative z-[28] mx-[23px] mt-8 sm:mt-9 mb-1">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-2.5 top-2.5 bottom-2.5 w-4 z-0"
                  style={{
                    clipPath: 'polygon(0 0, 100% 10%, 100% 100%, 0 90%, 40% 50%)',
                    background: 'linear-gradient(90deg, #B59F72 0%, #DFD0AD 70%, #9E8758 100%)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-2.5 top-2.5 bottom-2.5 w-4 z-0"
                  style={{
                    clipPath: 'polygon(100% 0, 0 10%, 0 100%, 100% 90%, 60% 50%)',
                    background: 'linear-gradient(270deg, #B59F72 0%, #DFD0AD 70%, #9E8758 100%)',
                  }}
                />

                <div className="relative z-10 bg-gradient-to-b from-[#FAF3DF] via-[#F2EAD3] to-[#EAE0C5] px-4 sm:px-5 pt-5 pb-4 text-center border-y border-[#D4AF37]/85 shadow-[0_12px_28px_rgba(0,0,0,0.78),inset_0_0_24px_rgba(166,132,68,0.16)]">
                  {/* Top & Bottom Gold Rules with Glowing Faceted Corner Diamonds */}
                  <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-2.5 -translate-y-1/2">
                    <span className="text-[#FFF8C4] text-[13px] drop-shadow-[0_0_6px_rgba(245,184,0,0.95)]">◆</span>
                    <div className="h-[2px] flex-1 mx-1 bg-gradient-to-r from-[#D4AF37] via-[#FFF8C4] to-[#D4AF37]" />
                    <div className="w-24" />
                    <div className="h-[2px] flex-1 mx-1 bg-gradient-to-l from-[#D4AF37] via-[#FFF8C4] to-[#D4AF37]" />
                    <span className="text-[#FFF8C4] text-[13px] drop-shadow-[0_0_6px_rgba(245,184,0,0.95)]">◆</span>
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-2.5 translate-y-1/2">
                    <span className="text-[#FFF8C4] text-[13px] drop-shadow-[0_0_6px_rgba(245,184,0,0.95)]">◆</span>
                    <div className="h-[2px] flex-1 mx-1 bg-gradient-to-r from-[#D4AF37] via-[#FFF8C4] to-[#D4AF37]" />
                    <span className="text-[9px] text-[#FFF8C4] mx-1">◆</span>
                    <div className="h-[2px] flex-1 mx-1 bg-gradient-to-l from-[#D4AF37] via-[#FFF8C4] to-[#D4AF37]" />
                    <span className="text-[#FFF8C4] text-[13px] drop-shadow-[0_0_6px_rgba(245,184,0,0.95)]">◆</span>
                  </div>

                  {/* Always-Animated Mirror-Chrome Filigree Golden Apple Crest + Orbiting Gold Dust */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-[52%] z-20">
                    <div
                      aria-hidden="true"
                      className="animate-gold-pulse absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-radial from-[#FFF8C4]/75 via-[#F5B800]/35 to-transparent blur-md"
                    />
                    {/* Local floating gold dust motes around the apple */}
                    <span aria-hidden="true" className="stardust-dot" style={{ top: '4px', left: '18px', animationDelay: '0s' }} />
                    <span aria-hidden="true" className="stardust-dot" style={{ top: '2px', right: '20px', animationDelay: '0.8s' }} />
                    <span aria-hidden="true" className="stardust-dot" style={{ bottom: '8px', left: '12px', animationDelay: '1.5s' }} />
                    <span aria-hidden="true" className="stardust-dot" style={{ bottom: '10px', right: '14px', animationDelay: '2.1s' }} />

                    <svg
                      width="136"
                      height="56"
                      viewBox="0 0 180 76"
                      aria-hidden="true"
                      className="relative drop-shadow-[0_5px_12px_rgba(0,0,0,0.62)] animate-float-apple"
                    >
                      <defs>
                        <radialGradient id="appleGoldBody" cx="35%" cy="28%" r="68%">
                          <stop offset="0%" stopColor="#FFFDE8" />
                          <stop offset="28%" stopColor="#F5B800" />
                          <stop offset="68%" stopColor="#D4AF37" />
                          <stop offset="100%" stopColor="#6B480A" />
                        </radialGradient>
                        <linearGradient id="appleLeafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#FFF8C4" />
                          <stop offset="100%" stopColor="#A87A20" />
                        </linearGradient>
                      </defs>

                      <g stroke="url(#appleLeafGrad)" strokeWidth="1.9" fill="none" strokeLinecap="round">
                        <path d="M 68 58 C 48 60, 32 52, 26 40 C 23 34, 30 29, 34 34 C 37 38, 34 42, 31 40" />
                        <path d="M 65 52 C 52 48, 48 39, 53 31" strokeWidth="1.4" />
                        <path d="M 112 58 C 132 60, 148 52, 154 40 C 157 34, 150 29, 146 34 C 143 38, 146 42, 149 40" />
                        <path d="M 115 52 C 128 48, 132 39, 127 31" strokeWidth="1.4" />
                      </g>

                      <path
                        d="M90 21 C90 13, 94 8, 98 5"
                        stroke="#7D5210"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        fill="none"
                      />
                      <path
                        d="M91 16 C97 7, 110 7, 112 14 C105 20, 96 20, 91 16 Z"
                        fill="url(#appleLeafGrad)"
                        stroke="#7D5611"
                        strokeWidth="1"
                      />
                      <path d="M93 15 Q102 13 109 13" stroke="#7D5611" strokeWidth="0.9" fill="none" />

                      <path
                        d="M90 24 C81 18, 66 22, 65 38 C64 54, 76 68, 86 68 C88.5 68, 90 66.2, 90 66.2 C90 66.2, 91.5 68, 94 68 C104 68, 116 54, 115 38 C114 22, 99 18, 90 24 Z"
                        fill="url(#appleGoldBody)"
                        stroke="#734808"
                        strokeWidth="1.3"
                      />

                      <g fill="none" stroke="#7A4E0B" strokeOpacity="0.52" strokeWidth="1.05" strokeLinecap="round">
                        <path d="M 90 28 L 90 62" />
                        <path d="M 90 35 C 82 32, 74 36, 76 43 C 78 48, 84 47, 82 42" />
                        <path d="M 90 35 C 98 32, 106 36, 104 43 C 102 48, 96 47, 98 42" />
                      </g>

                      <ellipse
                        cx="78"
                        cy="35"
                        rx="4.4"
                        ry="8.8"
                        transform="rotate(-18 78 35)"
                        fill="rgba(255, 253, 240, 0.62)"
                      />
                    </svg>
                  </div>

                  {/* 4-Point Gold Sparkles inside Parchment */}
                  <span aria-hidden="true" className="animate-twinkle absolute left-4 top-4 text-[#C89B34] text-[13px]">
                    ✦
                  </span>
                  <span aria-hidden="true" className="animate-twinkle absolute right-5 top-5 text-[#C89B34] text-[13px]" style={{ animationDelay: '1.1s' }}>
                    ✦
                  </span>
                  <span aria-hidden="true" className="animate-twinkle absolute right-14 bottom-13 text-[#C89B34] text-[12px]" style={{ animationDelay: '1.8s' }}>
                    ✦
                  </span>

                  {/* Transparent Borderless Portrait of Whitney White */}
                  <div className="pointer-events-none absolute bottom-[1px] left-0.5 sm:left-1.5 z-20 w-[92px] sm:w-[112px]">
                    {isLive && (
                      <div
                        aria-hidden="true"
                        className="animate-gold-pulse absolute inset-1 rounded-full bg-radial from-[#FFF8C4]/45 via-[#F5B800]/20 to-transparent blur-md"
                      />
                    )}
                    <img
                      src="/assets/whitney-portrait-cutout.png"
                      alt="Whitney White"
                      className="relative w-full h-auto block drop-shadow-[0_4px_10px_rgba(0,0,0,0.28)]"
                    />
                  </div>

                  <div className="relative z-10 pl-[84px] sm:pl-[104px] pr-2 sm:pr-4">
                    <h2 className="font-display italic font-extrabold text-[1.18rem] sm:text-[1.44rem] leading-[1.12] text-[#0D0F0D] tracking-tight drop-shadow-[0_1px_0_rgba(212,175,55,0.55)]">
                      Whitney’s Golden Apple
                      <br />
                      Birthday Mystery
                    </h2>

                    <div className="my-1.5 flex items-center justify-center gap-1.5 text-[#C49635]">
                      <span className="h-[1px] w-6 bg-[#C49635]/55" />
                      <span className="text-[7px]">◆</span>
                      <span className="text-[11px]">◆</span>
                      <span className="text-[7px]">◆</span>
                      <span className="h-[1px] w-6 bg-[#C49635]/55" />
                    </div>

                    <p className="font-sans-ui font-semibold text-[0.62rem] sm:text-[0.71rem] leading-snug text-[#0D2B22] max-w-[260px] mx-auto">
                      In Honor of Whitney White’s 36th Birthday
                      <br />
                      &amp; 12-Year Teaching MVP Milestone
                    </p>
                  </div>

                  {/* Golden Magnifying Glass Crest overlapping lower-right corner */}
                  <motion.div
                    aria-hidden="true"
                    animate={
                      isLive && clueLensActive && (pointer.active || activeClue)
                        ? {
                            x: ((pointer.active ? pointer.x : activeClue!.x) - 84) * 2.4,
                            y: ((pointer.active ? pointer.y : activeClue!.y) - 52) * 3.4,
                            rotate: -10,
                            scale: 1.15,
                          }
                        : isLive && !prefersReducedMotion
                        ? {
                            x: 0,
                            y: [0, -3, 0],
                            rotate: [22, 18, 22],
                            scale: 1,
                          }
                        : { x: 0, y: 0, rotate: 22, scale: 1 }
                    }
                    transition={
                      isLive && clueLensActive
                        ? { type: 'spring', stiffness: 260, damping: 24 }
                        : isLive
                        ? { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
                        : { duration: 0.2 }
                    }
                    className="pointer-events-none absolute -bottom-8 right-1.5 sm:right-2.5 z-30"
                  >
                    {isLive && (
                      <div
                        aria-hidden="true"
                        className="animate-gold-pulse absolute top-1 left-1 w-12 h-12 rounded-full bg-radial from-[#FFF8C4]/55 via-[#F5B800]/25 to-transparent blur-md"
                      />
                    )}
                    <svg
                      width="56"
                      height="92"
                      viewBox="0 0 64 110"
                      className="relative drop-shadow-[0_8px_14px_rgba(0,0,0,0.52)]"
                    >
                      <defs>
                        <linearGradient id="glassRim" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#FFF8C4" />
                          <stop offset="45%" stopColor="#F5B800" />
                          <stop offset="100%" stopColor="#7C5412" />
                        </linearGradient>
                        <radialGradient id="glassLens" cx="35%" cy="35%" r="65%">
                          <stop offset="0%" stopColor="rgba(255,255,255,0.54)" />
                          <stop offset="65%" stopColor="rgba(247,237,208,0.2)" />
                          <stop offset="100%" stopColor="rgba(212,175,55,0.28)" />
                        </radialGradient>
                      </defs>
                      <circle cx="32" cy="30" r="21" fill="url(#glassLens)" />
                      <circle cx="32" cy="30" r="22" fill="none" stroke="url(#glassRim)" strokeWidth="5" />
                      <circle cx="32" cy="30" r="19" fill="none" stroke="#FFF8C4" strokeWidth="0.9" strokeOpacity="0.65" />
                      <path d="M 20 22 A 14 14 0 0 1 36 16" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="2.2" strokeLinecap="round" />
                      <rect x="28" y="52" width="8" height="8" rx="1.5" fill="url(#glassRim)" />
                      <rect x="27" y="60" width="10" height="42" rx="5" fill="url(#glassRim)" />
                      <line x1="30" y1="64" x2="30" y2="98" stroke="#FFF8C4" strokeWidth="1.2" strokeOpacity="0.55" />
                    </svg>
                  </motion.div>
                </div>
              </div>

              {/* LOWER SECTION: EVENT DETAILS, DIVIDERS, DRESS CODE, RSVP, TAGLINE */}
              <div
                className={`relative z-[28] px-6 sm:px-8 pt-1 text-center flex flex-col items-center justify-between flex-1 ${
                  isLive ? 'pb-11 sm:pb-12' : 'pb-7 sm:pb-8'
                }`}
              >
                <div>
                  <p className="font-sans-ui font-semibold text-[0.66rem] sm:text-[0.72rem] tracking-[0.14em] uppercase text-[#E6CE88]">
                    A Murder Mystery Dinner
                  </p>
                  <p className="font-display font-bold text-[1.04rem] sm:text-[1.18rem] tracking-[0.02em] text-[#FBF6E6] leading-tight mt-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                    SATURDAY, FEBRUARY 6, 2027
                  </p>
                  <p className="font-display font-bold text-[1.06rem] sm:text-[1.2rem] text-[#FFF8D8] leading-tight">
                    6:30 PM
                  </p>
                </div>

                <div>
                  <div className="relative">
                    <p className="font-display font-bold text-[1.2rem] sm:text-[1.36rem] tracking-[0.06em] gold-foil-text leading-tight">
                      IDA CLAIRE
                    </p>
                    <p
                      aria-hidden="true"
                      className="font-display font-bold text-[1.2rem] sm:text-[1.36rem] tracking-[0.06em] gold-shimmer-overlay absolute inset-0 pointer-events-none leading-tight"
                    >
                      IDA CLAIRE
                    </p>
                  </div>
                  <p className="font-sans-ui font-medium text-[0.72rem] sm:text-[0.8rem] text-[#F4EFE2] mt-0.5">
                    7300 Jones Maltsberger Rd, San Antonio, TX
                  </p>
                </div>

                {/* Top Art-Deco Triple-Diamond Gold Divider */}
                <div aria-hidden="true" className="relative overflow-hidden flex items-center justify-center gap-1.5 w-full max-w-[320px]">
                  <span className="text-[10px] text-[#FFF8C4] drop-shadow-[0_0_5px_rgba(245,184,0,0.9)]">◆</span>
                  <span className="h-[1.5px] flex-1 bg-gradient-to-r from-[#F5B800] via-[#FFF8C4] to-[#D4AF37]" />
                  <span className="text-[8px] text-[#F5B800]">◆</span>
                  <span className="text-[12px] text-[#FFF8C4]">◆</span>
                  <span className="text-[8px] text-[#F5B800]">◆</span>
                  <span className="h-[1.5px] flex-1 bg-gradient-to-l from-[#F5B800] via-[#FFF8C4] to-[#D4AF37]" />
                  <span className="text-[10px] text-[#FFF8C4] drop-shadow-[0_0_5px_rgba(245,184,0,0.9)]">◆</span>
                  <span className="badge-sheen-sweep pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/75 to-transparent" />
                </div>

                {/* Dress Code & RSVP */}
                <div className="space-y-1">
                  <p className="font-sans-ui text-[0.65rem] sm:text-[0.71rem] leading-snug tracking-[0.03em] text-[#F5EFE0]">
                    <span className="font-bold text-[#F5B800]">DRESS CODE:</span>{' '}
                    <span className="font-semibold">VINTAGE SOUTHERN PREP &amp; FACULTY CHIC</span>
                    <br />
                    <span className="font-semibold text-[#FFF8C4]">(ACCENTED IN YELLOW!)</span>
                  </p>

                  {isLive ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenRsvp();
                      }}
                      className="relative z-40 inline-block font-sans-ui font-bold text-[0.72rem] sm:text-[0.8rem] tracking-[0.05em] text-[#F5D67B] underline decoration-[#F5B800]/75 underline-offset-4 hover:text-[#FFF8C4] hover:decoration-[#FFF8C4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8C4] rounded-sm"
                    >
                      RSVP TO TRENT BY JANUARY 20TH
                    </button>
                  ) : (
                    <p className="pointer-events-none font-sans-ui font-bold text-[0.72rem] sm:text-[0.8rem] tracking-[0.05em] text-[#F5D67B]">
                      RSVP TO TRENT BY JANUARY 20TH
                    </p>
                  )}
                </div>

                {/* Bottom Art-Deco Triple-Diamond Gold Divider */}
                <div aria-hidden="true" className="relative overflow-hidden flex items-center justify-center gap-1.5 w-full max-w-[320px]">
                  <span className="text-[10px] text-[#FFF8C4] drop-shadow-[0_0_5px_rgba(245,184,0,0.9)]">◆</span>
                  <span className="h-[1.5px] flex-1 bg-gradient-to-r from-[#F5B800] via-[#FFF8C4] to-[#D4AF37]" />
                  <span className="text-[8px] text-[#F5B800]">◆</span>
                  <span className="text-[12px] text-[#FFF8C4]">◆</span>
                  <span className="text-[8px] text-[#F5B800]">◆</span>
                  <span className="h-[1.5px] flex-1 bg-gradient-to-l from-[#F5B800] via-[#FFF8C4] to-[#D4AF37]" />
                  <span className="text-[10px] text-[#FFF8C4] drop-shadow-[0_0_5px_rgba(245,184,0,0.9)]">◆</span>
                  <span className="badge-sheen-sweep pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/75 to-transparent" style={{ animationDelay: '1.2s' }} />
                </div>

                {/* Bottom Tagline */}
                <p
                  className={`font-sans-ui font-medium text-[0.61rem] sm:text-[0.67rem] leading-[1.4] tracking-[0.04em] text-[#F4ECDA] uppercase max-w-[330px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                    isLive ? '-mt-2' : ''
                  }`}
                >
                  A botched sabotage, a $50,000 grant, and
                  <br />
                  15 suspects... who is trying to ruin Whitney’s big night?
                </p>

                {/* INITIAL STATE PILL AT BOTTOM OF FLYER */}
                {!isLive && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onActivateLive();
                    }}
                    className="relative z-40 mt-0.5 inline-flex items-center justify-center gap-2 rounded-full border border-[#FFF8C4]/85 bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] pl-1.5 pr-4 py-1 min-h-[36px] text-[11px] sm:text-xs font-bold text-[#060908] shadow-[0_4px_18px_rgba(245,184,0,0.45)] hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8C4]"
                  >
                    <span className="relative w-7 h-7 rounded-full overflow-hidden border border-[#FFF8C4]/70 bg-[#060908] shrink-0 shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                      <img
                        src="/assets/whitney-touchpoint-icon.jpg"
                        alt="Whitney White touchpoint icon"
                        className="w-full h-full object-cover object-center scale-105"
                      />
                    </span>
                    <span>✨ Click / Tap Flyer to Go Live</span>
                  </button>
                )}
              </div>

              {/* Interactive Clue Lens Reveal Overlay */}
              {isLive && clueLensActive && (
                <div className="pointer-events-none absolute inset-0 z-50">
                  {CLUE_HOTSPOTS.map((spot) => {
                    const isSelected = activeClue?.id === spot.id;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedClueId(spot.id);
                        }}
                        aria-label={spot.label}
                        aria-pressed={isSelected}
                        style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                        className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8C4] rounded-full"
                      >
                        <span
                          className={`w-7 h-7 rounded-full border-2 transition-all duration-200 flex items-center justify-center text-[11px] font-bold ${
                            isSelected
                              ? 'scale-115 border-[#FFF8C4] bg-[#F5B800] text-[#050706] shadow-[0_0_20px_rgba(245,184,0,0.95)]'
                              : 'scale-100 border-[#F5B800]/85 bg-[#060908]/90 text-[#FFF8C4] hover:scale-105'
                          }`}
                        >
                          {spot.code}
                        </span>
                      </button>
                    );
                  })}

                  {activeClue && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="pointer-events-auto absolute inset-x-3.5 bottom-3 rounded-xl border border-[#F5B800]/80 bg-[#060908]/95 px-3.5 py-2.5 text-left shadow-[0_12px_32px_rgba(0,0,0,0.92)] backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#F5B800]">
                          {activeClue.label}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {CLUE_HOTSPOTS.map((spot) => (
                            <button
                              key={spot.id}
                              type="button"
                              onClick={() => setSelectedClueId(spot.id)}
                              aria-label={`Select ${spot.label}`}
                              className={`w-6 h-6 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                                activeClue.id === spot.id
                                  ? 'bg-[#F5B800] text-[#050706]'
                                  : 'border border-[#D4AF37]/45 bg-[#0D2B22]/85 text-[#FFF8C4] hover:border-[#F5B800]'
                              }`}
                            >
                              {spot.code}
                            </button>
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-[#FFF8C4] mt-1 leading-snug">
                        {activeClue.detail}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>

      {/* Live Stage Controls */}
      {isLive && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!clueLensActive) {
                setSelectedClueId('sabotage');
              }
              onToggleClueLens();
            }}
            disabled={showOriginal}
            aria-pressed={clueLensActive}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800] disabled:opacity-40 disabled:cursor-not-allowed ${
              clueLensActive && !showOriginal
                ? 'border-[#FFF8C4] bg-[#F5B800]/20 text-[#FFF8C4]'
                : 'border-[#D4AF37]/35 bg-[#0D2B22]/90 text-[#F5EFE0] hover:border-[#F5B800]/65'
            }`}
          >
            <Search className="w-3.5 h-3.5 text-[#F5B800]" />
            <span>{clueLensActive ? 'Clue Lens On' : 'Inspect Clues'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleOriginal}
            aria-pressed={showOriginal}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800] ${
              showOriginal
                ? 'border-[#FFF8C4] bg-[#F5B800]/20 text-[#FFF8C4]'
                : 'border-[#D4AF37]/35 bg-[#0D2B22]/90 text-[#F5EFE0] hover:border-[#F5B800]/65'
            }`}
          >
            <Eye className="w-3.5 h-3.5 text-[#F5B800]" />
            <span>{showOriginal ? 'Show Live Animation' : 'Compare Original'}</span>
          </button>

          <button
            type="button"
            onClick={onResetStatic}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border border-[#D4AF37]/35 bg-[#0D2B22]/90 text-xs font-medium text-[#F5EFE0] hover:border-[#F5B800]/65 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#F5B800]" />
            <span>Reset Static</span>
          </button>
        </div>
      )}
    </div>
  );
};
