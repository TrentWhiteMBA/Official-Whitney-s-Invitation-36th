import { useCallback, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { motion } from 'motion/react';
import { ArrowLeft, CalendarPlus, Check, Copy, MapPin, Sparkles } from 'lucide-react';
import { AmbientStageCanvas } from './components/AmbientStageCanvas';
import { AnimatedFlyer } from './components/AnimatedFlyer';
import { CountdownStrip } from './components/CountdownStrip';
import { GoldenAppleOverlay } from './components/GoldenAppleOverlay';
import type { SoundtrackTrackMode } from './components/MusicCircleButton';
import { MysteryBoxIntro } from './components/MysteryBoxIntro';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RsvpSection } from './components/RsvpSection';
import {
  SoundtrackPlayer,
  type SoundtrackPlayerHandle,
} from './components/SoundtrackPlayer';

type AppStage = 'unbox' | 'intro' | 'flyer' | 'rsvp';

const VENUE_ADDRESS = 'Ida Claire, 7300 Jones Maltsberger Rd, San Antonio, TX';

function getVenueDirectionsUrl(): string {
  const encodedQuery = encodeURIComponent(VENUE_ADDRESS);
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    const isAppleMobile =
      /iPad|iPhone|iPod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAppleSafariDesktop =
      /Macintosh/i.test(ua) && /Safari/i.test(ua) && !/Chrome|CriOS|Edg/i.test(ua);
    if (isAppleMobile || isAppleSafariDesktop) {
      return `https://maps.apple.com/?q=${encodedQuery}`;
    }
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;
}

function downloadCalendarInvite() {
  const summary = '36 Candles & A Cold Case: Whitney’s Golden Apple Birthday Mystery';
  const description =
    'A Murder Mystery Dinner honoring Whitney White’s 36th Birthday & 12-Year Teaching MVP Milestone. Please keep the murder mystery confidential—it is a surprise to Whitney until the very last minute leading up to the dinner by the Host. Dress Code: Vintage Southern Prep & Faculty Chic (Accented in Yellow!). RSVP to Trent by January 20th.';

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//36 Candles & A Cold Case//EN',
    'BEGIN:VEVENT',
    'UID:whitney-36-candles-cold-case-20270206@idaclaire',
    'DTSTAMP:20261207T150000Z',
    'DTSTART:20270207T003000Z',
    'DTEND:20270207T033000Z',
    `SUMMARY:${summary}`,
    'LOCATION:Ida Claire, 7300 Jones Maltsberger Rd, San Antonio, TX',
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'whitney-golden-apple-mystery.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [stage, setStage] = useState<AppStage>('unbox');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [trackMode, setTrackMode] = useState<SoundtrackTrackMode>('vocal');
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [clueLensActive, setClueLensActive] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [unboxAppleEmerging, setUnboxAppleEmerging] = useState(false);

  const soundtrackRef = useRef<SoundtrackPlayerHandle | null>(null);
  const pendingTransitionActionRef = useRef<(() => void) | null>(null);

  const handleToggleMusic = useCallback(() => {
    soundtrackRef.current?.togglePlay();
  }, []);

  const enterFlyerFromIntro = useCallback(() => {
    // Swap from Fever lyrics (knF-VcqW5kk) to Fever Instrumental (VO6ZfFuc8MM) on entry gesture
    soundtrackRef.current?.switchToInstrumental();
    pendingTransitionActionRef.current = null;
    setStage('flyer');
    setIsTransitioning(true);
  }, []);

  const runWithGoldenAppleTransition = useCallback((action: () => void) => {
    pendingTransitionActionRef.current = action;
    setIsTransitioning(true);
  }, []);

  const navigateWithGoldenApple = useCallback(
    (nextStage: 'flyer' | 'rsvp') => {
      runWithGoldenAppleTransition(() => {
        setStage(nextStage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    },
    [runWithGoldenAppleTransition]
  );

  const handleCompleteUnbox = useCallback(() => {
    setUnboxAppleEmerging(false);
    setStage('intro');
  }, []);

  const handleReturnToWelcome = useCallback(() => {
    pendingTransitionActionRef.current = null;
    setIsTransitioning(false);
    setUnboxAppleEmerging(false);
    setStage('intro');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleReplayBox = useCallback(() => {
    pendingTransitionActionRef.current = null;
    setIsTransitioning(false);
    setUnboxAppleEmerging(false);
    setStage('unbox');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOverlayDismiss = useCallback(() => {
    if (stage === 'intro' && !isTransitioning) {
      enterFlyerFromIntro();
      return;
    }

    if (isTransitioning) {
      setIsTransitioning(false);
      const pendingAction = pendingTransitionActionRef.current;
      pendingTransitionActionRef.current = null;
      if (pendingAction) {
        pendingAction();
      }
    }
  }, [enterFlyerFromIntro, isTransitioning, stage]);

  const handleActivateLive = useCallback(() => {
    flushSync(() => {
      setIsLive(true);
    });
    soundtrackRef.current?.playFromGesture();
  }, []);

  const handleResetStatic = useCallback(() => {
    setIsLive(false);
    setClueLensActive(false);
    setShowOriginal(false);
  }, []);

  const handleToggleClueLens = useCallback(() => {
    setClueLensActive((v) => !v);
  }, []);

  const handleToggleOriginal = useCallback(() => {
    setShowOriginal((v) => !v);
    setClueLensActive(false);
  }, []);

  const handleDownloadCalendarWithTransition = useCallback(() => {
    runWithGoldenAppleTransition(() => {
      downloadCalendarInvite();
    });
  }, [runWithGoldenAppleTransition]);

  const handleCopyAddress = useCallback(() => {
    const copyPromise = navigator.clipboard
      ?.writeText('Ida Claire, 7300 Jones Maltsberger Rd, San Antonio, TX')
      .catch(() => undefined);

    runWithGoldenAppleTransition(() => {
      void Promise.resolve(copyPromise).then(() => {
        setCopiedAddress(true);
        window.setTimeout(() => setCopiedAddress(false), 2400);
      });
    });
  }, [runWithGoldenAppleTransition]);

  const overlayMode = isTransitioning
    ? 'transition'
    : stage === 'intro'
    ? 'intro'
    : stage === 'unbox'
    ? 'unbox'
    : null;

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#0D2B22] via-[#071611] to-[#060908] text-[#F5EFE0] overflow-x-hidden flex flex-col justify-between">
      {/* Launch Mystery Box Sequence overlaid transparently above the single persistent Golden Apple stage */}
      <MysteryBoxIntro
        isOpen={stage === 'unbox'}
        onBeginOpen={() => soundtrackRef.current?.playFromGesture()}
        onAppleEmergeStart={() => setUnboxAppleEmerging(true)}
        onComplete={handleCompleteUnbox}
      />

      {/* Persistent Single Golden Apple Video Screen across unbox -> intro -> transitions */}
      <GoldenAppleOverlay
        mode={overlayMode}
        onDismiss={handleOverlayDismiss}
        onReplayBox={handleReplayBox}
        unboxAppleEmerging={unboxAppleEmerging}
        onVideoStart={() => soundtrackRef.current?.syncWithVideoStart()}
        isPlaying={musicPlaying}
        trackMode={trackMode}
        needsAudioUnlock={needsAudioUnlock}
        onToggleMusic={handleToggleMusic}
      />

      {/* Ambient Stage Canvas — Gold Dust floating everywhere across the screen when overlay is closed */}
      <AmbientStageCanvas isLive={!overlayMode && stage !== 'unbox'} density="lush" className="z-0" />

      {stage === 'rsvp' && (
        <div className="relative z-10 flex-1 flex flex-col justify-between">
          <RsvpSection
            onBackToFlyer={() => navigateWithGoldenApple('flyer')}
            onReturnToWelcome={handleReturnToWelcome}
            isPlaying={musicPlaying}
            trackMode={trackMode}
            needsAudioUnlock={needsAudioUnlock}
            onToggleMusic={handleToggleMusic}
          />
        </div>
      )}

      {stage === 'flyer' && (
        <motion.div
          key="flyer"
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{
            opacity: isTransitioning ? 0.18 : 1,
            scale: isTransitioning ? 0.985 : 1,
          }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex-1 flex flex-col justify-between"
        >
          <header className="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-1 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleReturnToWelcome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#d4af37] bg-[#0d281e] text-xs font-semibold text-[#fbf6e8] shadow-[0_4px_14px_rgba(0,0,0,0.45)] hover:text-[#f2d16b] hover:border-[#f2d16b] hover:bg-[#13382a] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f2d16b]"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#f2d16b]" />
              <span>Welcome</span>
            </button>
          </header>

          <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-6 sm:pt-5 sm:pb-8 lg:py-8 my-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Primary Focal Anchor: Interactive Flyer */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <AnimatedFlyer
                isLive={isLive}
                onActivateLive={handleActivateLive}
                onResetStatic={handleResetStatic}
                onOpenRsvp={() => navigateWithGoldenApple('rsvp')}
                clueLensActive={clueLensActive}
                onToggleClueLens={handleToggleClueLens}
                showOriginal={showOriginal}
                onToggleOriginal={handleToggleOriginal}
                isPlaying={musicPlaying}
                trackMode={trackMode}
                needsAudioUnlock={needsAudioUnlock}
                onToggleMusic={handleToggleMusic}
              />
            </div>

            {/* Right Column: Complementary Host Briefing, Countdown & Actions */}
            <div className="lg:col-span-7 space-y-6 pb-10 lg:pb-0">
              <div className="space-y-3">
                <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#D4AF37]">
                  Confidential Guest Briefing
                </p>
                <h1 className="font-display font-bold text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.1] tracking-tight text-[#FFF8C4] [text-wrap:balance]">
                  Keep the Mystery Under Wraps
                </h1>
                <p className="text-sm sm:text-base leading-relaxed text-[#E6DEC2] max-w-xl">
                  The murder mystery is a surprise to Whitney until the very last minute
                  leading up to the dinner—please keep it confidential until the Host
                  reveals it.
                </p>
              </div>

              {/* Real-time Countdown */}
              <CountdownStrip />

              {/* Touch-Friendly Single-Screen Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={!isLive}
                  onClick={() => navigateWithGoldenApple('rsvp')}
                  title={
                    isLive
                      ? 'Open RSVP Dossier'
                      : 'Click or tap the flyer to go live and enable RSVP'
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908] text-xs sm:text-sm font-bold hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8C4]"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isLive ? 'RSVP Now' : 'Go Live to RSVP'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCalendarWithTransition}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/35 bg-[#0D2B22]/75 text-xs sm:text-sm font-medium text-[#FFF8C4] hover:border-[#F5B800]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
                >
                  <CalendarPlus className="w-4 h-4 text-[#F5B800]" />
                  <span>Add to Calendar</span>
                </button>

                <a
                  href={getVenueDirectionsUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/35 bg-[#0D2B22]/75 text-xs sm:text-sm font-medium text-[#FFF8C4] hover:border-[#F5B800]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
                >
                  <MapPin className="w-4 h-4 text-[#F5B800]" />
                  <span>Directions</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/30 bg-[#060908]/60 text-xs sm:text-sm font-medium text-[#D8CFAF] hover:border-[#F5B800]/60 hover:text-[#FFF8C4] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
                >
                  {copiedAddress ? (
                    <>
                      <Check className="w-4 h-4 text-[#F5B800]" />
                      <span>Address Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#D4AF37]" />
                      <span>Copy Address</span>
                    </>
                  )}
                </button>

                <PWAInstallButton onRunTransition={runWithGoldenAppleTransition} />
              </div>
            </div>
          </div>
        </main>
        </motion.div>
      )}

      {/* Persistent Root Audio Engine: Fever Lyrics (knF-VcqW5kk) on Intro -> Fever 2003 Instrumental (VO6ZfFuc8MM) across Flyer & RSVP */}
      <SoundtrackPlayer
        ref={soundtrackRef}
        onPlayingChange={setMusicPlaying}
        onTrackModeChange={setTrackMode}
        onNeedsUnlockChange={setNeedsAudioUnlock}
      />
    </div>
  );
}
