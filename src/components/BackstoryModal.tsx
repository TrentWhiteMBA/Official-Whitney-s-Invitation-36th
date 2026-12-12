import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, X } from 'lucide-react';

interface BackstorySealButtonProps {
  onOpen: () => void;
}

export const BackstorySealButton: React.FC<BackstorySealButtonProps> = ({ onOpen }) => {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.stopPropagation();
        }
      }}
      aria-label="Open Case File #0036 Backstory"
      className="group flex flex-col items-center gap-1 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8C4] rounded-xl px-1 py-0.5"
    >
      <span className="relative inline-flex items-center justify-center w-10 h-10 rounded-full border-2 border-[#FFF8C4]/85 bg-[radial-gradient(circle_at_30%_28%,#FFF8D6_0%,#E6C158_32%,#D4AF37_64%,#8B6514_100%)] shadow-[0_0_20px_rgba(212,175,55,0.45),0_4px_14px_rgba(0,0,0,0.85),inset_0_1px_2px_rgba(255,255,255,0.7)] overflow-hidden transition-all duration-200 group-hover:scale-110 group-hover:shadow-[0_0_26px_rgba(255,248,196,0.7),0_6px_18px_rgba(0,0,0,0.9)] group-active:scale-95">
        {/* Subtle sweeping metallic gold sheen */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-[#FFFDF0]/60 to-transparent badge-sheen-sweep"
        />
        {/* Inner engraved metallic-gold seal ring */}
        <span
          aria-hidden="true"
          className="absolute inset-[3px] rounded-full border border-[#0d281e]/40 pointer-events-none"
        />
        {/* Dossier + Wax Seal Crest SVG */}
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="relative text-[#0d281e] drop-shadow-[0_1px_0_rgba(255,248,196,0.55)]"
        >
          <path
            d="M7 3.75H14.2L18.25 7.8V19.25C18.25 20.08 17.58 20.75 16.75 20.75H7C6.17 20.75 5.5 20.08 5.5 19.25V5.25C5.5 4.42 6.17 3.75 7 3.75Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M14 3.75V8H18.25"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.75 11.75H15M8.75 15H13"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#FFF8C4] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] whitespace-nowrap">
        Backstory
      </span>
    </button>
  );
};

interface BackstoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CornerFiligree: React.FC<{ positionClass: string }> = ({ positionClass }) => (
  <svg
    width="34"
    height="34"
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none absolute text-[#d4af37] opacity-85 ${positionClass}`}
  >
    <path
      d="M2 24V6C2 3.79086 3.79086 2 6 2H24"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M6 17V7.5C6 6.67157 6.67157 6 7.5 6H17"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeOpacity="0.65"
      strokeLinecap="round"
    />
    <circle cx="6" cy="6" r="1.6" fill="currentColor" />
    <path
      d="M10.5 2C11.5 4.5 13.5 5.5 16 6"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeLinecap="round"
    />
    <path
      d="M2 10.5C4.5 11.5 5.5 13.5 6 16"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeLinecap="round"
    />
  </svg>
);

export const BackstoryModal: React.FC<BackstoryModalProps> = ({ isOpen, onClose }) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape, true);
    return () => window.removeEventListener('keydown', handleEscape, true);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="backstory-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="backstory-modal-title"
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6 bg-[#040c09]/82 backdrop-blur-sm cursor-default"
        >
          <motion.div
            key="backstory-modal-card"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.93, y: 16 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 10 }
            }
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-2xl border-2 border-[#d4af37] bg-[#0d281e] shadow-[0_28px_80px_rgba(0,0,0,0.92),0_0_48px_rgba(212,175,55,0.28)] p-2 sm:p-3 text-left"
          >
            {/* Subtle outer corner gold filigree on the dark emerald frame */}
            <CornerFiligree positionClass="top-2 left-2" />
            <CornerFiligree positionClass="top-2 right-2 rotate-90" />
            <CornerFiligree positionClass="bottom-2 left-2 -rotate-90" />
            <CornerFiligree positionClass="bottom-2 right-2 rotate-180" />

            {/* Top-right Close ("×") button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Close backstory"
              className="absolute top-3.5 right-3.5 z-20 inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#d4af37]/75 bg-[#0d281e]/95 text-[#fbf6e8] hover:border-[#FFF8C4] hover:bg-[#143a2c] hover:text-[#FFF8C4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8C4]"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Inner Cream Parchment Dossier Sheet with Gold Border */}
            <div className="relative rounded-xl border border-[#d4af37]/80 bg-[#fbf6e8] overflow-hidden">
              {/* Dark Emerald Header Band */}
              <div className="relative bg-[#0d281e] px-5 sm:px-7 pt-5 pb-4.5 pr-14 overflow-hidden">
                {/* Ambient warm gold aura behind header apple */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-8 left-0 w-44 h-44 rounded-full bg-radial from-[#F5B800]/22 via-[#d4af37]/8 to-transparent blur-2xl"
                />

                <div className="relative flex items-start gap-4">
                  {/* Pure Refined 24k Golden Apple & Magnifying Glass Accent */}
                  <div
                    aria-hidden="true"
                    className="relative shrink-0 mt-0.5 flex items-center justify-center w-14 h-14"
                  >
                    {/* Soft pulsing gold halo */}
                    <div
                      className={`absolute inset-0 rounded-full bg-radial from-[#FFF8C4]/45 via-[#d4af37]/25 to-transparent blur-md ${
                        prefersReducedMotion ? '' : 'animate-gold-pulse'
                      }`}
                    />
                    {/* Circular emerald-noir medallion framing the pure 24k Golden Apple photo */}
                    <div
                      className={`relative w-13 h-13 rounded-full border border-[#d4af37] bg-[#06150f] overflow-hidden shadow-[0_0_20px_rgba(212,175,55,0.45),inset_0_1px_2px_rgba(255,248,196,0.35)] ${
                        prefersReducedMotion ? '' : 'animate-float-apple'
                      }`}
                    >
                      <img
                        src="/apple-touch-icon.png"
                        alt=""
                        className="w-full h-full object-cover scale-[1.2] brightness-110 contrast-105"
                      />
                      {!prefersReducedMotion && (
                        <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-[#FFFDF0]/35 to-transparent badge-sheen-sweep" />
                      )}
                    </div>

                    {/* Subtle gold stardust glint */}
                    {!prefersReducedMotion && (
                      <span
                        className="starburst-glint !w-3.5 !h-3.5"
                        style={{ top: '2px', left: '4px', animationDelay: '0.4s' }}
                      />
                    )}

                    {/* Animated metallic-gold Magnifying Glass accent */}
                    <motion.svg
                      width="24"
                      height="24"
                      viewBox="0 0 28 28"
                      fill="none"
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : {
                              rotate: [-6, 6, -6],
                              x: [0, 1.5, 0],
                              y: [0, -1.5, 0],
                            }
                      }
                      transition={{
                        duration: 4.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="absolute -bottom-1 -right-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] will-change-transform"
                    >
                      <circle
                        cx="11.5"
                        cy="11.5"
                        r="7"
                        fill="#0d281e"
                        fillOpacity="0.62"
                        stroke="#F8DC88"
                        strokeWidth="2.2"
                      />
                      <path
                        d="M8.2 9.2C9.1 8 10.6 7.4 12.1 7.6"
                        stroke="#FFF8E1"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M16.7 16.7L23.5 23.5"
                        stroke="#D4AF37"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M16.7 16.7L23.5 23.5"
                        stroke="#FFF3BF"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                    </motion.svg>
                  </div>

                  <motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className="min-w-0"
                  >
                    <h2
                      id="backstory-modal-title"
                      className="relative font-display text-lg sm:text-xl font-bold tracking-[0.04em] text-[#fbf6e8] leading-snug [text-wrap:balance]"
                    >
                      <span>CASE FILE #0036: THE BACKSTORY</span>
                      {!prefersReducedMotion && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 gold-shimmer-overlay opacity-75"
                        >
                          CASE FILE #0036: THE BACKSTORY
                        </span>
                      )}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-[13px] font-medium leading-relaxed text-[#EED588]">
                      Whitney White’s 36th Birthday &amp; 12-Year Teaching MVP Milestone • Saturday, February 6, 2027 • 6:30 PM • Ida Claire
                    </p>
                  </motion.div>
                </div>

                {/* Animated metallic gold divider line */}
                <div
                  aria-hidden="true"
                  className="relative h-[2px] w-full mt-4 -mb-4.5 bg-gradient-to-r from-[#8B6514] via-[#d4af37] to-[#8B6514] overflow-hidden"
                >
                  {!prefersReducedMotion && (
                    <span className="absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-[#FFFDF0]/90 to-transparent badge-sheen-sweep" />
                  )}
                </div>
              </div>

              {/* Cream Parchment Body */}
              <div className="relative px-5 sm:px-7 py-5 sm:py-6 text-[#0d281e] overflow-hidden">
                <CornerFiligree positionClass="top-2 left-2 opacity-45" />
                <CornerFiligree positionClass="bottom-2 right-2 rotate-180 opacity-45" />

                {/* Subtle warm parchment ambient shimmer sweep */}
                {!prefersReducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: '-110%', opacity: 0 }}
                    animate={{ x: '130%', opacity: [0, 0.45, 0] }}
                    transition={{
                      duration: 2.2,
                      delay: 0.25,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#fffdf7]/70 to-transparent skew-x-[-18deg]"
                  />
                )}

                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  className="relative space-y-5 text-[#0d281e]"
                >
                  <p className="font-display text-[15px] sm:text-base leading-[1.72]">
                    On this night, friends, faculty, and guests gather at Ida Claire to celebrate Whitney White’s 36th birthday and 12-year teaching MVP milestone. A 24k Golden Apple and a $50,000.00 AUE Milestone Endowment Check were sent for her tribute, yet the velvet folder turned up empty right before the toast—and there are whispers of a botched drink setup and a mysterious tonic. Question the suspects, watch for clue drops, cast your guest award votes, and turn in your Official Verdict Ballot before the reveal—right before all 36 candles are lit.
                  </p>

                  <div className="pt-4 border-t border-[#d4af37]/50 space-y-2.5">
                    <h3 className="font-display text-sm sm:text-[15px] font-bold tracking-[0.08em] text-[#0d281e]">
                      HOW TO PLAY
                    </h3>
                    <ul className="space-y-2 font-sans-ui text-[13.5px] sm:text-[14.5px] leading-[1.6] text-[#0d281e]">
                      <li>
                        • <strong>Step Into Your Role:</strong> Check your assigned role in the app or card—whether you’re one of the 15 suspects guarding your alibi or an investigator tracking leads.
                      </li>
                      <li>
                        • <strong>Question &amp; Connect Clues:</strong> Mingle, compare alibis, and connect what you hear to the check swap, drink setup, tonic, and timed clue drops.
                      </li>
                      <li>
                        • <strong>Vote &amp; Submit Your Ballot:</strong> Cast your guest votes for Best Dressed, Best Investigator, and Best Actor, and turn in your Official Verdict Ballot before the reveal—right before all 36 candles are lit.
                      </li>
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-[#d4af37]/35 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#d4af37] bg-[#0d281e] text-xs font-semibold text-[#fbf6e8] shadow-[0_4px_14px_rgba(0,0,0,0.28)] hover:text-[#f2d16b] hover:border-[#f2d16b] hover:bg-[#13382a] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#f2d16b]" />
                      <span>Welcome</span>
                    </button>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
