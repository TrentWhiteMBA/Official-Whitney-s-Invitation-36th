import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface MysteryBoxIntroProps {
  isOpen: boolean;
  onBeginOpen?: () => void;
  onAppleEmergeStart?: () => void;
  onComplete: () => void;
}

type UnboxPhase = 'idle' | 'opening' | 'boxDissolving';
type ExhibitKey = 'boxClosed' | 'boxOpen' | 'champagne' | 'potion' | 'velvet';

const ASSETS: Record<ExhibitKey, { src: string; alt: string }> = {
  boxClosed: {
    src: '/assets/aistudio/image_a1012171.png',
    alt: 'Ornate 24k engraved metallic-gold keepsake box with dark emerald trim and floral medallion clasp',
  },
  boxOpen: {
    src: '/src/assets/images/ornate_gold_box_hinged_open_1796757234796.jpg',
    alt: 'Ornate 24k engraved metallic-gold keepsake box realistically hinged open with gold barrel hinges and glowing emerald velvet interior',
  },
  champagne: {
    src: '/src/assets/images/champagne_flute_3d_1796755048646.jpg',
    alt: '3D crystal champagne flute with golden bubbly champagne and metallic gold rim',
  },
  potion: {
    src: '/src/assets/images/unlabeled_potion_3d_1796755049734.jpg',
    alt: '3D small unlabeled glass potion bottle filled with glowing emerald-gold tonic',
  },
  velvet: {
    src: '/src/assets/images/velvet_folder_3d_1796755048781.jpg',
    alt: '3D rich crimson-burgundy velvet portfolio folder with metallic gold corner guards and clasp',
  },
};

// Strictly uses `closest-side` so alpha reaches 0 BEFORE touching any side or corner of the square image (zero square border)
const BORDERLESS_FEATHER_STYLE: React.CSSProperties = {
  WebkitMaskImage:
    'radial-gradient(closest-side at 50% 50%, #000 54%, rgba(0,0,0,0.82) 72%, rgba(0,0,0,0.28) 87%, rgba(0,0,0,0.04) 95%, transparent 99%)',
  maskImage:
    'radial-gradient(closest-side at 50% 50%, #000 54%, rgba(0,0,0,0.82) 72%, rgba(0,0,0,0.28) 87%, rgba(0,0,0,0.04) 95%, transparent 99%)',
};

// Wider inner solid zone for the box so the tall raised hinged lid remains crisp while edges stay 100% transparent
const BOX_FEATHER_STYLE: React.CSSProperties = {
  WebkitMaskImage:
    'radial-gradient(closest-side at 50% 50%, #000 68%, rgba(0,0,0,0.88) 82%, rgba(0,0,0,0.34) 92%, transparent 99%)',
  maskImage:
    'radial-gradient(closest-side at 50% 50%, #000 68%, rgba(0,0,0,0.88) 82%, rgba(0,0,0,0.34) 92%, transparent 99%)',
};

export const MysteryBoxIntro: React.FC<MysteryBoxIntroProps> = ({
  isOpen,
  onBeginOpen,
  onAppleEmergeStart,
  onComplete,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<UnboxPhase>('idle');
  const [revealedStep, setRevealedStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [failedImages, setFailedImages] = useState<Partial<Record<ExhibitKey, boolean>>>({});
  const [viewport, setViewport] = useState(() => ({
    vw: typeof window !== 'undefined' ? window.innerWidth : 390,
    vh: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onAppleEmergeStartRef = useRef(onAppleEmergeStart);
  onAppleEmergeStartRef.current = onAppleEmergeStart;

  const clearAllTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  // Preload all studio images (including open & closed box) immediately so lid opening & item emergence have zero pop-in
  useEffect(() => {
    if (!isOpen) return;
    (Object.values(ASSETS) as Array<{ src: string }>).forEach(({ src }) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = src;
    });
  }, [isOpen]);

  // Track viewport size cleanly for GPU pixel-offset flight trajectories
  useEffect(() => {
    if (!isOpen) return;
    const handleResize = () => {
      setViewport({ vw: window.innerWidth, vh: window.innerHeight });
    };
    handleResize();
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      clearAllTimers();
      return;
    }
    completedRef.current = false;
    setPhase('idle');
    setRevealedStep(0);
    return () => clearAllTimers();
  }, [isOpen]);

  const markImageFailed = (key: ExhibitKey) => {
    setFailedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const finishToSplash = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearAllTimers();
    onCompleteRef.current();
  };

  const handleOpenBox = () => {
    if (phase !== 'idle') return;
    onBeginOpen?.();
    setPhase('opening');

    // 1) Box actually opens first (0 -> 880ms) -> 2) Champagne -> 3) Unlabeled Tonic -> 4) Velvet Folder
    // Right when the single Golden Apple video begins emerging from GoldenAppleOverlay (t4 = 5500ms),
    // items 1-3 immediately dissolve off screen. Once the Apple is centered (tBoxDissolve = 8050ms),
    // the open box dissolves completely off screen before transitioning cleanly into the Welcome HUD.
    const t1 = prefersReducedMotion ? 220 : 880;
    const t2 = prefersReducedMotion ? 640 : 2350;
    const t3 = prefersReducedMotion ? 1060 : 3850;
    const t4 = prefersReducedMotion ? 1500 : 5500;
    const tBoxDissolve = prefersReducedMotion ? 2150 : 8050;
    const tComplete = prefersReducedMotion ? 2550 : 9400;

    timersRef.current.push(
      window.setTimeout(() => setRevealedStep(1), t1),
      window.setTimeout(() => setRevealedStep(2), t2),
      window.setTimeout(() => setRevealedStep(3), t3),
      window.setTimeout(() => {
        setRevealedStep(4);
        onAppleEmergeStartRef.current?.();
      }, t4),
      window.setTimeout(() => setPhase('boxDissolving'), tBoxDissolve),
      window.setTimeout(() => finishToSplash(), tComplete)
    );
  };

  const handleSkip = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    onBeginOpen?.();
    finishToSplash();
  };

  // Free, asymmetrical, borderless floating coordinates anchored from viewport center (0, 0)
  const positions = useMemo(() => {
    const { vw, vh } = viewport;
    return {
      boxY: Math.min(vh * 0.29, 232),
      champagne: {
        x: -Math.min(vw * 0.29, 285),
        y: -Math.min(vh * 0.27, 215),
      },
      potion: {
        x: Math.min(vw * 0.29, 285),
        y: -Math.min(vh * 0.24, 190),
      },
      velvet: {
        x: -Math.min(vw * 0.27, 270),
        y: Math.min(vh * 0.09, 64),
      },
    };
  }, [viewport]);

  // Other 3 items immediately go off the screen right when the Golden Apple starts coming out (step 4)
  const itemsDissolving = revealedStep >= 4;
  // Gold box itself dissolves after the Golden Apple has come out onto the screen
  const isBoxDissolving = phase === 'boxDissolving';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="mystery-box-launch"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.2 : 0.35, ease: 'easeOut' }}
          className="fixed inset-0 z-[75] bg-transparent select-none overflow-hidden"
        >
          {/* Subtle Skip Option in Top-Right Corner */}
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Skip intro animation and go straight to Golden Apple splash screen"
            className="fixed top-5 right-5 z-40 inline-flex items-center justify-center px-3.5 py-2 min-h-[40px] rounded-xl border border-[#d4af37]/55 bg-[#0d281e]/90 text-xs font-medium tracking-[0.06em] text-[#fbf6e8]/90 hover:text-[#f2d16b] hover:border-[#f2d16b] hover:bg-[#13382a] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f2d16b]"
          >
            Skip
          </button>

          {/* GPU-Composited Free-Floating Stage Centered at (0, 0) */}
          <div className="pointer-events-none fixed inset-0 z-[18] overflow-hidden">
            {/* (1) Champagne Glass — emerges out of open box, dissolves off screen immediately when Golden Apple starts emerging */}
            {revealedStep >= 1 && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? { x: positions.champagne.x, y: positions.champagne.y, opacity: 0, scale: 0.92 }
                      : { x: 0, y: positions.boxY - 12, opacity: 0, scale: 0.14, rotate: -14 }
                  }
                  animate={{
                    x: itemsDissolving ? positions.champagne.x - 18 : positions.champagne.x,
                    y: itemsDissolving ? positions.champagne.y - 26 : positions.champagne.y,
                    opacity: itemsDissolving ? 0 : 1,
                    scale: itemsDissolving ? 0.8 : 1,
                    filter: itemsDissolving ? 'blur(7px)' : 'blur(0px)',
                    rotate: -4,
                  }}
                  transition={{
                    duration: itemsDissolving ? (prefersReducedMotion ? 0.3 : 1.25) : prefersReducedMotion ? 0.35 : 2.05,
                    ease: [0.18, 0.9, 0.28, 1],
                  }}
                  className="w-[min(34vw,21vh)] h-[min(34vw,21vh)] sm:w-[min(28vw,26vh)] sm:h-[min(28vw,26vh)] max-w-[235px] max-h-[235px] will-change-transform mix-blend-screen"
                >
                  <motion.div
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            x: [0, 8, -6, 0],
                            y: [0, -12, -3, 0],
                            rotate: [-2, 3, -1, -2],
                          }
                    }
                    transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="relative w-full h-full flex items-center justify-center"
                  >
                    {!failedImages.champagne ? (
                      <img
                        src={ASSETS.champagne.src}
                        alt={ASSETS.champagne.alt}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => markImageFailed('champagne')}
                        style={BORDERLESS_FEATHER_STYLE}
                        className="relative w-full h-full object-contain brightness-[0.94] contrast-[1.16]"
                      />
                    ) : (
                      <span className="font-display text-sm text-[#f2d16b]">Champagne Glass</span>
                    )}
                  </motion.div>
                </motion.div>
              </div>
            )}

            {/* (2) Unlabeled Potion Bottle — emerges out of open box, dissolves off screen immediately when Golden Apple starts emerging */}
            {revealedStep >= 2 && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? { x: positions.potion.x, y: positions.potion.y, opacity: 0, scale: 0.92 }
                      : { x: 0, y: positions.boxY - 12, opacity: 0, scale: 0.14, rotate: 12 }
                  }
                  animate={{
                    x: itemsDissolving ? positions.potion.x + 18 : positions.potion.x,
                    y: itemsDissolving ? positions.potion.y - 26 : positions.potion.y,
                    opacity: itemsDissolving ? 0 : 1,
                    scale: itemsDissolving ? 0.8 : 1,
                    filter: itemsDissolving ? 'blur(7px)' : 'blur(0px)',
                    rotate: 5,
                  }}
                  transition={{
                    duration: itemsDissolving ? (prefersReducedMotion ? 0.3 : 1.25) : prefersReducedMotion ? 0.35 : 2.05,
                    ease: [0.18, 0.9, 0.28, 1],
                  }}
                  className="w-[min(34vw,21vh)] h-[min(34vw,21vh)] sm:w-[min(28vw,26vh)] sm:h-[min(28vw,26vh)] max-w-[235px] max-h-[235px] will-change-transform mix-blend-screen"
                >
                  <motion.div
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            x: [0, -9, 6, 0],
                            y: [0, -14, -4, 0],
                            rotate: [2, -3, 1.5, 2],
                          }
                    }
                    transition={{ duration: 7.8, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
                    className="relative w-full h-full flex items-center justify-center"
                  >
                    {!failedImages.potion ? (
                      <img
                        src={ASSETS.potion.src}
                        alt={ASSETS.potion.alt}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => markImageFailed('potion')}
                        style={BORDERLESS_FEATHER_STYLE}
                        className="relative w-full h-full object-contain brightness-[0.94] contrast-[1.16]"
                      />
                    ) : (
                      <span className="font-display text-sm text-[#f2d16b]">Unlabeled Tonic</span>
                    )}
                  </motion.div>
                </motion.div>
              </div>
            )}

            {/* (3) Rich Crimson-Burgundy Velvet Folder — emerges out of open box, dissolves off screen immediately when Golden Apple starts emerging */}
            {revealedStep >= 3 && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? { x: positions.velvet.x, y: positions.velvet.y, opacity: 0, scale: 0.92 }
                      : { x: 0, y: positions.boxY - 12, opacity: 0, scale: 0.14, rotate: -10 }
                  }
                  animate={{
                    x: itemsDissolving ? positions.velvet.x - 18 : positions.velvet.x,
                    y: itemsDissolving ? positions.velvet.y + 12 : positions.velvet.y,
                    opacity: itemsDissolving ? 0 : 1,
                    scale: itemsDissolving ? 0.8 : 1,
                    filter: itemsDissolving ? 'blur(7px)' : 'blur(0px)',
                    rotate: -3,
                  }}
                  transition={{
                    duration: itemsDissolving ? (prefersReducedMotion ? 0.3 : 1.25) : prefersReducedMotion ? 0.35 : 2.05,
                    ease: [0.18, 0.9, 0.28, 1],
                  }}
                  className="w-[min(36vw,22vh)] h-[min(36vw,22vh)] sm:w-[min(29vw,27vh)] sm:h-[min(29vw,27vh)] max-w-[245px] max-h-[245px] will-change-transform mix-blend-lighten"
                >
                  <motion.div
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            x: [0, 7, -7, 0],
                            y: [0, -10, -3, 0],
                            rotate: [-1.5, 2.5, -0.5, -1.5],
                          }
                    }
                    transition={{ duration: 8.2, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                    className="relative w-full h-full flex items-center justify-center"
                  >
                    {!failedImages.velvet ? (
                      <img
                        src={ASSETS.velvet.src}
                        alt={ASSETS.velvet.alt}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => markImageFailed('velvet')}
                        style={BORDERLESS_FEATHER_STYLE}
                        className="relative w-full h-full object-contain brightness-[0.94] contrast-[1.18]"
                      />
                    ) : (
                      <span className="font-display text-sm text-[#fbf6e8]">Velvet Folder</span>
                    )}
                  </motion.div>
                </motion.div>
              </div>
            )}
          </div>

          {/* Borderless Tiny Metallic-Gold Box Anchor — actually opens (closed -> glowing hinged lid), dissolves ONLY after Golden Apple has emerged */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
            <motion.div
              initial={{ y: -12 }}
              animate={{
                y: phase === 'idle' ? -12 : positions.boxY,
                opacity: isBoxDissolving ? 0 : 1,
                scale: isBoxDissolving ? 0.8 : 1,
                filter: isBoxDissolving ? 'blur(6px)' : 'blur(0px)',
              }}
              transition={{
                duration: isBoxDissolving ? (prefersReducedMotion ? 0.35 : 1.25) : prefersReducedMotion ? 0.4 : 1.5,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex flex-col items-center justify-center text-center will-change-transform"
            >
              <motion.button
                type="button"
                onClick={handleOpenBox}
                disabled={phase !== 'idle'}
                aria-label="Tap the metallic-gold box to open and reveal the mystery"
                whileHover={phase === 'idle' && !prefersReducedMotion ? { scale: 1.06 } : undefined}
                whileTap={phase === 'idle' && !prefersReducedMotion ? { scale: 0.95 } : undefined}
                className={`relative flex flex-col items-center justify-center border-0 outline-none focus:outline-none focus-visible:drop-shadow-[0_0_18px_rgba(242,209,107,0.85)] bg-transparent p-0 ${
                  phase === 'idle' ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {/* Soft Borderless Golden Aura matching GoldenAppleOverlay */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-radial from-[#F5B800]/38 via-[#0D2B22]/24 to-transparent blur-3xl transition-all duration-1000 ${
                    phase !== 'idle' ? 'opacity-100 scale-150' : 'opacity-75 scale-100'
                  }`}
                />

                {/* Soft Rising Volumetric Golden Light Plume emerging from inside the open chest */}
                <AnimatePresence>
                  {phase !== 'idle' && !isBoxDissolving && (
                    <motion.div
                      initial={{ opacity: 0, scaleY: 0.15, scaleX: 0.6 }}
                      animate={{
                        opacity: [0, 0.85, 0.52],
                        scaleY: [0.15, 1.45, 1.2],
                        scaleX: [0.6, 1.35, 1.15],
                      }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-44 h-44 origin-bottom bg-gradient-to-t from-[#FFF8C4]/70 via-[#d4af37]/28 to-transparent blur-2xl"
                    />
                  )}
                </AnimatePresence>

                {/* Realistic 3D Hinged Gold Keepsake Box — smoothly transitions from closed box into hinged-open gold box */}
                <motion.div
                  animate={
                    phase === 'idle'
                      ? prefersReducedMotion
                        ? { y: 0, scale: 1 }
                        : { y: [0, -6, 0], scale: [1, 1.02, 1] }
                      : prefersReducedMotion
                      ? { y: 0, scale: 1 }
                      : { y: [0, -4, 0], scale: [1, 1.05, 1.02] }
                  }
                  transition={
                    phase === 'idle' && !prefersReducedMotion
                      ? { duration: 3.8, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 1.25, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center will-change-transform mix-blend-screen"
                >
                  {/* Closed Ornate Gold Box */}
                  {!failedImages.boxClosed ? (
                    <motion.img
                      src={ASSETS.boxClosed.src}
                      alt={ASSETS.boxClosed.alt}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('boxClosed')}
                      style={BOX_FEATHER_STYLE}
                      animate={{
                        opacity: phase === 'idle' ? 1 : 0,
                        scale: phase === 'idle' ? 1 : 1.02,
                      }}
                      transition={{ duration: prefersReducedMotion ? 0.25 : 0.72, ease: 'easeInOut' }}
                      className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.94] contrast-[1.18]"
                    />
                  ) : null}

                  {/* Realistically Hinged Open Ornate Gold Box (barrel hinges + emerald velvet lining + warm glow) */}
                  {!failedImages.boxOpen ? (
                    <motion.img
                      src={ASSETS.boxOpen.src}
                      alt={ASSETS.boxOpen.alt}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('boxOpen')}
                      style={BOX_FEATHER_STYLE}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{
                        opacity: phase === 'idle' ? 0 : 1,
                        scale: phase === 'idle' ? 0.98 : 1,
                      }}
                      transition={{ duration: prefersReducedMotion ? 0.25 : 0.75, ease: [0.16, 1, 0.3, 1] }}
                      className="relative w-full h-full object-contain brightness-[0.96] contrast-[1.14]"
                    />
                  ) : (
                    <span className="font-display text-sm font-semibold text-[#f2d16b]">
                      Case #0036
                    </span>
                  )}
                </motion.div>
              </motion.button>

              {/* Subtle Editorial Subtitle Below Box */}
              <div className="mt-1 sm:mt-2 space-y-1 pointer-events-none whitespace-nowrap">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#d4af37]">
                  36 Candles &amp; A Cold Case
                </p>
                <p className="font-display italic text-sm sm:text-base text-[#fbf6e8]">
                  {phase === 'idle'
                    ? 'Tap the gold box to open'
                    : isBoxDissolving
                    ? 'Enter the Mystery…'
                    : revealedStep === 0
                    ? 'Opening Case File #0036…'
                    : revealedStep === 1
                    ? 'The Champagne Glass'
                    : revealedStep === 2
                    ? 'An Unlabeled Tonic'
                    : revealedStep === 3
                    ? 'The Velvet Folder'
                    : 'The 24k Golden Apple'}
                </p>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
