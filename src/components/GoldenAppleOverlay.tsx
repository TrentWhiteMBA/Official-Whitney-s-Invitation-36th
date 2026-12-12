import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { RotateCcw, Volume2 } from 'lucide-react';
import { AmbientStageCanvas } from './AmbientStageCanvas';
import { BackstoryModal, BackstorySealButton } from './BackstoryModal';
import { FloatingPhotoBackdrop } from './FloatingPhotoBackdrop';
import { MusicCircleButton, type SoundtrackTrackMode } from './MusicCircleButton';

export type GoldenAppleOverlayMode = 'unbox' | 'intro' | 'transition' | null;

interface GoldenAppleOverlayProps {
  mode: GoldenAppleOverlayMode;
  onDismiss: () => void;
  onReplayBox?: () => void;
  unboxAppleEmerging?: boolean;
  onVideoStart?: () => void;
  isPlaying: boolean;
  trackMode: SoundtrackTrackMode;
  needsAudioUnlock: boolean;
  onToggleMusic: () => void;
}

// 3.6s Golden Apple transition (within 3-4s window, dismissible on tap)
const TRANSITION_DURATION_MS = 3600;
const APPLE_VIDEO_SRC = '/assets/aistudio/gemini_generated_video_810FDAF4_fa548a6a.mp4';

interface IntroPhraseSlide {
  id: string;
  text: string;
  italic?: boolean;
  durationMs: number;
}

const INTRO_ROTATION: IntroPhraseSlide[] = [
  { id: 'apple-solo', text: '', durationMs: 4200 },
  { id: '36-candles', text: '36 Candles', durationMs: 5000 },
  { id: 'cold-case', text: 'A Cold Case', durationMs: 5000 },
  {
    id: 'welcome',
    text: 'Welcome to Whitney’s Murder Mystery Invitation',
    italic: true,
    durationMs: 6000,
  },
];

const TRANSITION_ROTATION: IntroPhraseSlide[] = [
  { id: '36-candles', text: '36 Candles', durationMs: 1750 },
  { id: 'cold-case', text: 'A Cold Case', durationMs: 1850 },
];

export const GoldenAppleOverlay: React.FC<GoldenAppleOverlayProps> = ({
  mode,
  onDismiss,
  onReplayBox,
  unboxAppleEmerging = false,
  onVideoStart,
  isPlaying,
  trackMode,
  needsAudioUnlock,
  onToggleMusic,
}) => {
  const [videoFailed, setVideoFailed] = useState(false);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [backstoryOpen, setBackstoryOpen] = useState(false);
  const [unboxOriginY, setUnboxOriginY] = useState(() =>
    typeof window !== 'undefined' ? Math.min(window.innerHeight * 0.29, 232) - 12 : 210
  );
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dismissedRef = useRef(false);
  const prevModeRef = useRef<GoldenAppleOverlayMode>(null);
  const lastActiveModeRef = useRef<Exclude<GoldenAppleOverlayMode, null>>('intro');
  if (mode) {
    lastActiveModeRef.current = mode;
  }
  const displayMode = mode ?? lastActiveModeRef.current;
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const updateOrigin = () => {
      setUnboxOriginY(Math.min(window.innerHeight * 0.29, 232) - 12);
    };
    updateOrigin();
    window.addEventListener('resize', updateOrigin, { passive: true });
    return () => window.removeEventListener('resize', updateOrigin);
  }, []);

  useEffect(() => {
    const prevMode = prevModeRef.current;
    prevModeRef.current = mode;

    if (!mode) {
      dismissedRef.current = false;
      setPhraseIndex(0);
      setBackstoryOpen(false);
      return;
    }

    if (mode !== 'intro') {
      setBackstoryOpen(false);
    }

    dismissedRef.current = false;
    setPhraseIndex(0);

    const videoEl = videoRef.current;
    if (videoEl) {
      try {
        // Keep the single video flowing uninterrupted across unbox -> intro -> transition
        if (mode === 'transition' && prevMode !== 'intro' && videoEl.currentTime > 0.25) {
          videoEl.currentTime = 0;
        }
        const targetRate = mode === 'transition' ? 1.06 : 1.0;
        if (videoEl.playbackRate !== targetRate) {
          videoEl.playbackRate = targetRate;
        }
        if (videoEl.paused) {
          const playPromise = videoEl.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              // Browser prevented autoplay; fallback visual remains visible.
            });
          }
        }
      } catch {
        // ignore
      }
    }

    if (mode === 'transition') {
      const timer = window.setTimeout(() => {
        if (!dismissedRef.current) {
          dismissedRef.current = true;
          onDismissRef.current();
        }
      }, TRANSITION_DURATION_MS);

      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [mode]);

  // Rotate phrases in sync with the Golden Apple video once past the unbox stage
  useEffect(() => {
    if (!mode || mode === 'unbox') return;
    const sequence = mode === 'intro' ? INTRO_ROTATION : TRANSITION_ROTATION;
    const currentSlide = sequence[phraseIndex % sequence.length];

    const stepTimer = window.setTimeout(() => {
      setPhraseIndex((prev) => (prev + 1) % sequence.length);
    }, currentSlide.durationMs);

    return () => window.clearTimeout(stepTimer);
  }, [mode, phraseIndex]);

  const handleUserDismiss = () => {
    if (mode === 'unbox' || backstoryOpen) return;
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    onDismissRef.current();
  };

  const sequence = displayMode === 'intro' ? INTRO_ROTATION : TRANSITION_ROTATION;
  const activeSlide = sequence[phraseIndex % sequence.length];
  const hasIntroPhrase = displayMode === 'intro' && Boolean(activeSlide?.text);

  return (
    <AnimatePresence>
      {mode && (
        <motion.div
          key="golden-apple-overlay"
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : displayMode === 'transition'
              ? { opacity: 0, scale: 1.03 }
              : displayMode === 'unbox'
              ? { opacity: 1 }
              : { opacity: 0 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 1, scale: 1 }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 1.05 }
          }
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          role={displayMode === 'unbox' ? undefined : 'button'}
          tabIndex={displayMode === 'unbox' ? -1 : 0}
          aria-label={
            displayMode === 'unbox'
              ? undefined
              : displayMode === 'intro'
              ? 'Click the Golden Apple to enter'
              : 'Golden Apple transition, tap to continue'
          }
          onClick={handleUserDismiss}
          onKeyDown={(e) => {
            if (displayMode === 'unbox' || backstoryOpen) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleUserDismiss();
            }
          }}
          className={`fixed inset-0 z-[65] flex flex-col items-center justify-center bg-[radial-gradient(ellipse_82%_74%_at_50%_44%,#0B2D21_0%,#051610_48%,#020806_88%,#010403_100%)] select-none focus-visible:outline-none overflow-hidden ${
            mode && mode !== 'unbox' ? 'cursor-pointer' : 'pointer-events-none cursor-default'
          }`}
        >
          {/* Subtle floating memory photos behind the Golden Apple video (z-[8]) on intro and transitions */}
          {displayMode !== 'unbox' && (
            <FloatingPhotoBackdrop mode={displayMode === 'transition' ? 'transition' : 'intro'} />
          )}

          {/* Ambient Gold Dust & Soft Bokeh floating across the entire emerald-noir viewport */}
          <AmbientStageCanvas isLive density="lush" className="z-20" />

          {/* GPU-composited Edge Smoke Curtains (fade in smoothly once on intro/transition) */}
          <motion.div
            aria-hidden="true"
            animate={
              displayMode === 'unbox'
                ? { opacity: 0 }
                : prefersReducedMotion
                ? { opacity: 0.75 }
                : {
                    x: [0, 10, -4, 0],
                    y: [0, -18, -6, 0],
                    opacity: [0.68, 0.92, 0.74, 0.68],
                  }
            }
            transition={
              displayMode === 'unbox'
                ? { duration: 0.3 }
                : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
            }
            className="pointer-events-none fixed inset-y-0 left-0 w-[34vw] max-w-[340px] h-full z-20 will-change-transform"
          >
            <svg
              viewBox="0 0 240 960"
              preserveAspectRatio="none"
              className="w-full h-full opacity-80 blur-md"
            >
              <defs>
                <linearGradient id="transitionSmokeLeft" x1="0%" y1="100%" x2="85%" y2="0%">
                  <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.44" />
                  <stop offset="48%" stopColor="#F5B800" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#FFF8C4" stopOpacity="0.05" />
                </linearGradient>
              </defs>
              <path
                d="M 10 980 C 95 820, 18 670, 96 520 C 168 380, 34 240, 112 90 C 148 20, 90 -30, 50 -60"
                fill="none"
                stroke="url(#transitionSmokeLeft)"
                strokeWidth="48"
                strokeLinecap="round"
              />
              <path
                d="M 22 960 C 98 810, 28 672, 92 528 C 154 390, 42 252, 108 104 C 138 36, 86 -20, 62 -50"
                fill="none"
                stroke="url(#transitionSmokeLeft)"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M 30 940 C 86 798, 36 668, 88 532 C 142 396, 52 260, 104 118"
                fill="none"
                stroke="#FFF8C4"
                strokeOpacity="0.32"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>

          <motion.div
            aria-hidden="true"
            animate={
              displayMode === 'unbox'
                ? { opacity: 0 }
                : prefersReducedMotion
                ? { opacity: 0.75 }
                : {
                    x: [0, -10, 4, 0],
                    y: [0, -16, -5, 0],
                    opacity: [0.66, 0.9, 0.72, 0.66],
                  }
            }
            transition={
              displayMode === 'unbox'
                ? { duration: 0.3 }
                : { duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }
            }
            className="pointer-events-none fixed inset-y-0 right-0 w-[34vw] max-w-[340px] h-full z-20 will-change-transform"
          >
            <svg
              viewBox="0 0 240 960"
              preserveAspectRatio="none"
              className="w-full h-full opacity-80 blur-md"
            >
              <defs>
                <linearGradient id="transitionSmokeRight" x1="100%" y1="100%" x2="15%" y2="0%">
                  <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.44" />
                  <stop offset="48%" stopColor="#F5B800" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#FFF8C4" stopOpacity="0.05" />
                </linearGradient>
              </defs>
              <path
                d="M 230 980 C 145 815, 222 665, 144 515 C 72 375, 206 235, 128 85 C 92 15, 150 -35, 190 -65"
                fill="none"
                stroke="url(#transitionSmokeRight)"
                strokeWidth="48"
                strokeLinecap="round"
              />
              <path
                d="M 218 960 C 142 806, 212 668, 148 524 C 86 386, 198 248, 132 100 C 102 32, 154 -22, 178 -52"
                fill="none"
                stroke="url(#transitionSmokeRight)"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M 210 940 C 154 794, 204 664, 152 528 C 98 392, 188 256, 136 114"
                fill="none"
                stroke="#FFF8C4"
                strokeOpacity="0.32"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>

          {/* Top-left Replay Gold Box & top-right Backstory seal / audio control on Intro */}
          {displayMode === 'intro' && onReplayBox && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onReplayBox();
              }}
              aria-label="Replay the opening gold mystery box animation"
              className="fixed top-5 left-5 z-40 inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#d4af37]/75 bg-[#0d281e]/90 text-xs font-semibold text-[#fbf6e8] shadow-[0_4px_14px_rgba(0,0,0,0.45)] hover:text-[#f2d16b] hover:border-[#f2d16b] hover:bg-[#13382a] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f2d16b]"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#f2d16b]" />
              <span>Replay Gold Box</span>
            </button>
          )}

          {displayMode === 'intro' && (
            <div className="fixed top-5 right-5 z-40 flex items-start gap-3">
              <MusicCircleButton
                isPlaying={isPlaying}
                trackMode={trackMode}
                needsUnlock={needsAudioUnlock}
                onToggle={onToggleMusic}
              />
              <BackstorySealButton onOpen={() => setBackstoryOpen(true)} />
            </div>
          )}

          <BackstoryModal
            isOpen={displayMode === 'intro' && backstoryOpen}
            onClose={() => setBackstoryOpen(false)}
          />

          {/* Deep 24k Gold ambient glow behind the Golden Apple */}
          <motion.div
            aria-hidden="true"
            animate={{
              opacity: displayMode === 'unbox' && !unboxAppleEmerging ? 0 : 0.75,
            }}
            transition={{ duration: 0.9 }}
            className="pointer-events-none absolute w-[min(92vw,580px)] h-[min(92vw,580px)] rounded-full bg-radial from-[#F5B800]/34 via-[#0D2B22]/28 to-transparent blur-3xl z-10"
          />

          {/* Single Persistent Full-Bleed Golden Apple Video — emerges seamlessly from the gold box and never reloads */}
          <motion.div
            initial={false}
            animate={
              displayMode === 'unbox'
                ? unboxAppleEmerging
                  ? { opacity: 1, scale: 1, y: 0 }
                  : prefersReducedMotion
                  ? { opacity: 0, scale: 0.94, y: 0 }
                  : { opacity: 0, scale: 0.12, y: unboxOriginY }
                : prefersReducedMotion
                ? { opacity: 1, scale: 1, y: 0 }
                : displayMode === 'transition'
                ? { opacity: 1, scale: 1.05, y: 0 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.08 }
            }
            transition={
              displayMode === 'unbox'
                ? unboxAppleEmerging
                  ? { duration: prefersReducedMotion ? 0.45 : 2.45, ease: [0.16, 1, 0.3, 1] }
                  : { duration: 0.25 }
                : displayMode === 'transition'
                ? {
                    opacity: { duration: 0.65, ease: 'easeOut' },
                    scale: { duration: 3.6, ease: [0.22, 1, 0.36, 1] },
                    y: { duration: 3.6, ease: [0.22, 1, 0.36, 1] },
                  }
                : { duration: 0.65, ease: 'easeOut' }
            }
            className="relative z-[15] w-full h-full flex items-center justify-center pointer-events-none mix-blend-screen will-change-transform"
          >
            {!videoFailed ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                onPlaying={() => onVideoStart?.()}
                onError={() => setVideoFailed(true)}
                className="apple-video-seamless block w-full h-full object-cover sm:w-auto sm:h-[96dvh] sm:max-w-[96vw] sm:object-contain brightness-[0.94] contrast-[1.12]"
              >
                <source src={APPLE_VIDEO_SRC} type="video/mp4" />
              </video>
            ) : (
              <div className="relative flex flex-col items-center justify-center w-72 h-96 sm:w-96 sm:h-[30rem]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-8 rounded-full bg-radial from-[#FFF8C4]/35 via-[#F5B800]/18 to-transparent blur-2xl animate-gold-pulse"
                />
                <img
                  src="/pwa-512x512.png"
                  alt="Golden Apple Emblem"
                  className="w-56 h-56 sm:w-64 sm:h-64 object-cover rounded-[36px] animate-float-apple"
                />
              </div>
            )}
          </motion.div>

          {/* Separate GPU-composited scrim (fades opacity only, never touches the <video> buffer) */}
          {displayMode === 'intro' && (
            <div
              aria-hidden="true"
              className={`pointer-events-none fixed inset-0 z-[26] bg-[radial-gradient(circle_at_center,rgba(2,8,6,0.50)_0%,rgba(2,8,6,0.16)_46%,transparent_72%)] transition-opacity duration-700 ease-out ${
                hasIntroPhrase ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}

          {/* FIRST SCREEN (Intro): Big, bold 24k gold phrases on their own composited layer */}
          {displayMode === 'intro' && (
            <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-6 text-center">
              <AnimatePresence mode="wait">
                {hasIntroPhrase && (
                  <motion.div
                    key={activeSlide.id}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                    transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                    className="relative max-w-[min(92vw,720px)] will-change-transform"
                  >
                    <p
                      className={`font-display ${
                        activeSlide.italic
                          ? 'italic font-bold text-[clamp(1.5rem,4.5vw,2.65rem)] leading-snug'
                          : 'font-black uppercase tracking-[0.06em] text-[clamp(2.25rem,7vw,4.25rem)] leading-[1.06]'
                      } gold-foil-intro`}
                    >
                      {activeSlide.text}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Soft bottom vignette so bottom title / cue reads crisply against the emerald-noir depth */}
          {displayMode !== 'unbox' && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-0 bottom-0 h-[28vh] z-[25] bg-gradient-to-t from-[#020806]/88 via-[#020806]/35 to-transparent"
            />
          )}

          {/* Bottom anchor: Screenshot-matched wide-tracked serif on transition; subtle enter prompt on intro */}
          {displayMode === 'unbox' ? null : displayMode === 'transition' ? (
            <div className="pointer-events-none fixed bottom-9 sm:bottom-11 inset-x-0 z-30 flex flex-col items-center justify-center px-6 text-center">
              <AnimatePresence mode="wait">
                <motion.p
                  key={activeSlide.id}
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="font-display font-medium uppercase tracking-[0.38em] pl-[0.38em] text-[13px] sm:text-[15px] text-[#FBF3D5] drop-shadow-[0_2px_14px_rgba(245,184,0,0.45)]"
                >
                  {activeSlide.text}
                </motion.p>
              </AnimatePresence>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="fixed bottom-6 sm:bottom-8 inset-x-0 z-30 flex flex-col items-center gap-2.5 px-4 pointer-events-none"
            >
              {needsAudioUnlock && !isPlaying && (
                <button
                  type="button"
                  data-music-toggle="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMusic();
                  }}
                  className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[#F5B800] bg-[#060908]/92 px-4 py-2 min-h-[40px] text-xs font-semibold text-[#FFF8C4] shadow-[0_0_24px_rgba(245,184,0,0.45),0_4px_20px_rgba(0,0,0,0.85)] hover:border-[#FFF8C4] hover:bg-[#0D2B22] transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#F5B800]" />
                  <span>Tap to Play Music</span>
                </button>
              )}
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FFF8C4]/80 bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#050706] shadow-[0_6px_28px_rgba(245,184,0,0.48)] animate-pulse">
                <span>✨ Touch Golden Apple to Enter</span>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
