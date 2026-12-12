import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  FlaskConical,
  Gavel,
  Gem,
  HeartPulse,
  KeyRound,
  Lock,
  RotateCw,
  Search,
  ShieldAlert,
  Shirt,
  Sparkles,
  Theater,
  Unlock,
  UserCheck,
  UtensilsCrossed,
} from 'lucide-react';
import {
  MYSTERY_CHARACTERS,
  type MysteryCharacter,
} from '../data/mysteryCharacters';
import type { RoleClaimRecord, RsvpRecord } from '../services/rsvpFirestore';

interface DraftHubBoardProps {
  claimsMap: Record<string, RoleClaimRecord>;
  activeRsvp: RsvpRecord | null;
  isHostAdmin: boolean;
  busyCharacterId: string | null;
  onClaimCharacter: (character: MysteryCharacter) => void;
  onReleaseMyCharacter: () => void;
  onAdminUnlockCharacter: (characterId: string) => void;
  onGoToRsvpForm: () => void;
}

type DeckPool = 'suspect' | 'detective';

function CharacterEmblem({ emblem }: { emblem: string }) {
  const cls = 'w-5 h-5 drop-shadow-[0_0_6px_rgba(255,216,84,0.7)]';
  switch (emblem) {
    case 'gavel':
      return <Gavel className={cls} />;
    case 'ledger':
      return <Briefcase className={cls} />;
    case 'crest':
      return <Crown className={cls} />;
    case 'keys':
    case 'lantern':
      return <KeyRound className={cls} />;
    case 'mask':
      return <Theater className={cls} />;
    case 'whistle':
    case 'trophy':
      return <Award className={cls} />;
    case 'flask':
      return <FlaskConical className={cls} />;
    case 'cloche':
      return <UtensilsCrossed className={cls} />;
    case 'compass':
      return <Compass className={cls} />;
    case 'camera':
      return <Camera className={cls} />;
    case 'diamond':
      return <Gem className={cls} />;
    case 'caduceus':
      return <HeartPulse className={cls} />;
    default:
      return <Search className={cls} />;
  }
}

export const DraftHubBoard: React.FC<DraftHubBoardProps> = ({
  claimsMap,
  activeRsvp,
  isHostAdmin,
  busyCharacterId,
  onClaimCharacter,
  onReleaseMyCharacter,
  onAdminUnlockCharacter,
  onGoToRsvpForm,
}) => {
  const [pool, setPool] = useState<DeckPool>('suspect');
  const [cardIndex, setCardIndex] = useState(0);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const pointerStartXRef = useRef<number | null>(null);
  const pointerStartYRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  const claimedCount = Object.keys(claimsMap).length;
  const suspectsClaimedCount = MYSTERY_CHARACTERS.filter(
    (c) => c.pool === 'suspect' && Boolean(claimsMap[c.id])
  ).length;
  const investigatorsClaimedCount = MYSTERY_CHARACTERS.filter(
    (c) => c.pool === 'detective' && Boolean(claimsMap[c.id])
  ).length;

  const canClaimRoles = Boolean(activeRsvp && activeRsvp.attending === 'yes');

  const deckCards = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return MYSTERY_CHARACTERS.filter((char) => {
      if (char.pool !== pool) return false;
      if (!q) return true;
      const claim = claimsMap[char.id];
      return (
        char.title.toLowerCase().includes(q) ||
        char.epithet.toLowerCase().includes(q) ||
        char.department.toLowerCase().includes(q) ||
        char.number.includes(q) ||
        (claim?.claimedByName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [claimsMap, pool, searchTerm]);

  const safeIndex = deckCards.length > 0 ? Math.min(cardIndex, deckCards.length - 1) : 0;
  const currentCard = deckCards[safeIndex] ?? null;

  useEffect(() => {
    if (cardIndex >= deckCards.length && deckCards.length > 0) {
      setCardIndex(0);
    }
  }, [cardIndex, deckCards.length]);

  const goToIndex = (nextIdx: number) => {
    if (deckCards.length === 0) return;
    const bounded = Math.max(0, Math.min(deckCards.length - 1, nextIdx));
    setCardIndex(bounded);
    setDragOffsetX(0);
  };

  const switchPool = (nextPool: DeckPool) => {
    setPool(nextPool);
    setCardIndex(0);
    setDragOffsetX(0);
  };

  const toggleFlip = (charId: string) => {
    setFlippedIds((prev) => ({ ...prev, [charId]: !prev[charId] }));
  };

  // Unified pointer/touch horizontal swipe gesture handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    pointerStartXRef.current = e.touches[0].clientX;
    pointerStartYRef.current = e.touches[0].clientY;
    didSwipeRef.current = false;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (pointerStartXRef.current === null || pointerStartYRef.current === null) return;
    const dx = e.touches[0].clientX - pointerStartXRef.current;
    const dy = e.touches[0].clientY - pointerStartYRef.current;
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
      didSwipeRef.current = true;
      setDragOffsetX(Math.max(-130, Math.min(130, dx)));
    }
  };

  const handleTouchEnd = () => {
    if (pointerStartXRef.current === null) return;
    if (dragOffsetX <= -48 && safeIndex < deckCards.length - 1) {
      goToIndex(safeIndex + 1);
    } else if (dragOffsetX >= 48 && safeIndex > 0) {
      goToIndex(safeIndex - 1);
    } else {
      setDragOffsetX(0);
    }
    pointerStartXRef.current = null;
    pointerStartYRef.current = null;
    setIsDragging(false);
    window.setTimeout(() => {
      didSwipeRef.current = false;
    }, 80);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    pointerStartXRef.current = e.clientX;
    pointerStartYRef.current = e.clientY;
    didSwipeRef.current = false;
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || pointerStartXRef.current === null) return;
    const dx = e.clientX - pointerStartXRef.current;
    if (Math.abs(dx) > 8) {
      didSwipeRef.current = true;
      setDragOffsetX(Math.max(-130, Math.min(130, dx)));
    }
  };

  const handleMouseUpOrLeave = () => {
    if (!isDragging) return;
    if (dragOffsetX <= -55 && safeIndex < deckCards.length - 1) {
      goToIndex(safeIndex + 1);
    } else if (dragOffsetX >= 55 && safeIndex > 0) {
      goToIndex(safeIndex - 1);
    } else {
      setDragOffsetX(0);
    }
    pointerStartXRef.current = null;
    pointerStartYRef.current = null;
    setIsDragging(false);
    window.setTimeout(() => {
      didSwipeRef.current = false;
    }, 80);
  };

  const currentClaim = currentCard ? claimsMap[currentCard.id] : undefined;
  const isClaimed = Boolean(currentClaim && currentClaim.status === 'claimed');
  const isMine = Boolean(
    isClaimed && activeRsvp && currentClaim?.claimedByGuestId === activeRsvp.guestId
  );
  const isFlipped = Boolean(currentCard && flippedIds[currentCard.id]);
  const isBusy = Boolean(currentCard && busyCharacterId === currentCard.id);

  return (
    <div className="space-y-5">
      {/* Live Status & Pool Selector Bar */}
      <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#0D2B22]/75 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5B800]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live Cloud Sync · {claimedCount} / 35 Roles Locked</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#FFF8C4]">
              Swipe Through the Character Dossier Deck
            </h2>
            <p className="text-xs sm:text-sm text-[#D8CFAF]">
              Swipe left or right through the manila case files, tap a card to flip for outfit tips, and tap{' '}
              <span className="text-[#F5B800] font-semibold">Claim This Role</span>.
            </p>
          </div>

          {/* Guest Sealed Role / RSVP Prompt Pill */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!activeRsvp ? (
              <button
                type="button"
                onClick={onGoToRsvpForm}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl btn-gold-flashy text-xs font-bold cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Sign In &amp; RSVP to Claim</span>
              </button>
            ) : activeRsvp.claimedCharacterTitle ? (
              <div className="flex items-center gap-2.5 rounded-xl bg-[#071611] border border-[#F5B800]/65 px-3 py-2">
                <UserCheck className="w-4 h-4 text-[#F5B800] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-[#D4AF37]">Your Sealed Role</p>
                  <p className="text-xs sm:text-sm font-bold text-[#F5B800] truncate max-w-[190px]">
                    {activeRsvp.claimedCharacterTitle}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyCharacterId !== null}
                  onClick={onReleaseMyCharacter}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[#D4AF37]/45 text-[11px] font-semibold text-[#FAF6EC]/85 hover:text-[#F5B800] hover:border-[#F5B800] cursor-pointer disabled:opacity-50"
                >
                  Release
                </button>
              </div>
            ) : activeRsvp.attending !== 'yes' ? (
              <button
                type="button"
                onClick={onGoToRsvpForm}
                className="px-3.5 py-2 min-h-[40px] rounded-xl border border-amber-400/50 bg-amber-950/50 text-xs font-semibold text-amber-200 cursor-pointer"
              >
                Switch RSVP to Attending: Yes to Claim
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-[#071611] px-3 py-2 text-xs text-emerald-200">
                <UserCheck className="w-3.5 h-3.5" />
                <span>Signed in: {activeRsvp.fullName}</span>
              </span>
            )}
          </div>
        </div>

        {/* Deck Controls: Suspects / Investigators + Search + Prev / Next */}
        <div className="pt-3.5 border-t border-[#D4AF37]/20 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-[#071611] border border-[#D4AF37]/38 gap-1">
            <button
              type="button"
              onClick={() => switchPool('suspect')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                pool === 'suspect'
                  ? 'bg-[#F5B800] text-[#070709] shadow-sm'
                  : 'text-[#FAF6EC]/80 hover:text-[#FAF6EC]'
              }`}
            >
              Suspects ({suspectsClaimedCount}/15)
            </button>
            <button
              type="button"
              onClick={() => switchPool('detective')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                pool === 'detective'
                  ? 'bg-[#F5B800] text-[#070709] shadow-sm'
                  : 'text-[#FAF6EC]/80 hover:text-[#FAF6EC]'
              }`}
            >
              Investigators ({investigatorsClaimedCount}/20)
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-2">
            <div className="relative flex-1 sm:flex-initial sm:w-48">
              <Search className="w-3.5 h-3.5 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCardIndex(0);
                }}
                placeholder="Filter cards..."
                aria-label="Filter deck cards"
                className="w-full min-h-[38px] pl-8 pr-2.5 py-1 rounded-xl bg-[#071611] border border-[#D4AF37]/35 text-xs text-[#FFF8C4] placeholder:text-[#D8CFAF]/45 focus:outline-none focus:border-[#F5B800]"
              />
            </div>

            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => goToIndex(safeIndex - 1)}
                disabled={safeIndex <= 0}
                aria-label="Previous character card"
                className="min-h-[38px] px-3 rounded-xl bg-[#071611] border border-[#D4AF37]/40 text-[#FAF6EC] hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-35 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Prev</span>
              </button>
              <span className="font-mono-tabular text-xs text-[#F4DC82] px-1.5 min-w-[44px] text-center">
                {deckCards.length > 0 ? `${safeIndex + 1} / ${deckCards.length}` : '0 / 0'}
              </span>
              <button
                type="button"
                onClick={() => goToIndex(safeIndex + 1)}
                disabled={safeIndex >= deckCards.length - 1}
                aria-label="Next character card"
                className="min-h-[38px] px-3 rounded-xl bg-[#071611] border border-[#D4AF37]/40 text-[#FAF6EC] hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-35 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Swipeable Manila Deck Stage */}
      {!currentCard ? (
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#060908]/80 p-8 text-center text-sm text-[#D8CFAF]">
          No cards match that filter.
        </div>
      ) : (
        <div className="w-full flex flex-col items-center">
          <div className="w-full flex items-center justify-center gap-4 sm:gap-6 py-1">
            {/* Desktop Left Arrow */}
            <button
              type="button"
              onClick={() => goToIndex(safeIndex - 1)}
              disabled={safeIndex <= 0}
              aria-label="Previous card"
              className="hidden md:inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#0B221B]/95 border border-[#D4AF37]/50 text-[#F4DC82] hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-30 transition-all shrink-0 cursor-pointer shadow-lg"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Stacked Card Deck Container with Swipe Support */}
            <div className="relative w-full max-w-[410px]">
              {/* Subtle deck stack shadows underneath */}
              {safeIndex < deckCards.length - 1 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 -bottom-2.5 top-3 rounded-3xl border border-[#D4AF37]/30 bg-[#0A221B]/80 rotate-[1.4deg]"
                />
              )}
              {safeIndex < deckCards.length - 2 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-6 -bottom-4 top-5 rounded-3xl border border-[#D4AF37]/20 bg-[#071813]/75 -rotate-[1.2deg]"
                />
              )}

              <div
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUpOrLeave}
                onMouseLeave={handleMouseUpOrLeave}
                style={{
                  transform:
                    dragOffsetX !== 0
                      ? `translateX(${dragOffsetX}px) rotate(${dragOffsetX * 0.03}deg)`
                      : undefined,
                  transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="relative z-10 w-full flex flex-col select-none touch-pan-y"
              >
                {/* 3D Flip Manila Card */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (didSwipeRef.current) return;
                    toggleFlip(currentCard.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleFlip(currentCard.id);
                    } else if (e.key === 'ArrowRight') {
                      goToIndex(safeIndex + 1);
                    } else if (e.key === 'ArrowLeft') {
                      goToIndex(safeIndex - 1);
                    }
                  }}
                  aria-label={`${currentCard.title} card. Tap to flip for outfit tips, or swipe left/right to browse deck.`}
                  className="flip-scene w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5B800] rounded-3xl"
                >
                  <div className={`flip-card-inner ${isFlipped ? 'is-flipped' : ''}`}>
                    {/* CARD FRONT: Emerald-Gold Frame + Warm Manila Case-File Dossier */}
                    <div className="flip-face flip-face-front rounded-3xl bg-gradient-to-b from-[#11372B] via-[#0D2B22] to-[#081A14] frame-gold-card p-3 sm:p-3.5 flex flex-col overflow-hidden">
                      <div className="relative z-10 flex items-center justify-between gap-2 px-2 pt-0.5 pb-2 text-xs">
                        <span className="font-mono-tabular text-[#F4DC82] font-semibold tracking-wider shrink-0">
                          No. {currentCard.number}
                        </span>
                        <span className="text-[#FAF6EC]/80 truncate text-right">
                          {currentCard.department}
                        </span>
                      </div>

                      {/* Warm Manila Case-File Band */}
                      <div className="relative z-10 flex-1 rounded-2xl ivory-flyer-band text-[#141917] p-4 sm:p-5 flex flex-col justify-between overflow-hidden min-h-[370px] sm:min-h-[395px]">
                        {/* Corner Folder Pin Marks */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-2 left-2.5 w-2.5 h-2.5 rounded-full border border-[#9E781E]/55 bg-[#FFFDF4]/70"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-2 right-2.5 w-2.5 h-2.5 rounded-full border border-[#9E781E]/55 bg-[#FFFDF4]/70"
                        />

                        {/* Diagonal Gold Claimed Stamp across Manila Folder */}
                        {isClaimed && currentClaim && (
                          <div className="pointer-events-none absolute inset-x-3 top-[43%] -translate-y-1/2 z-30 flex justify-center animate-stamp-pop">
                            <div className="stamp-claimed-gold rounded-xl px-4 py-2.5 text-center max-w-full">
                              <p className="font-mono-tabular text-[10px] tracking-[0.2em] font-bold uppercase opacity-80">
                                {isMine ? 'Your Sealed Role' : 'Role Locked'}
                              </p>
                              <p className="font-display text-sm sm:text-base font-extrabold leading-tight break-words">
                                CLAIMED BY {currentClaim.claimedByName.toUpperCase()}
                              </p>
                            </div>
                          </div>
                        )}

                        <div className={`pt-2 ${isClaimed && !isMine ? 'opacity-65' : 'opacity-100'}`}>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-[#164536] via-[#0D2B22] to-[#071611] text-[#FFE885] border-2 border-[#F5D36A] flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(245,198,56,0.42),0_4px_10px_rgba(0,0,0,0.45)]">
                              <CharacterEmblem emblem={currentCard.emblem} />
                            </div>
                            <span className="text-xs font-semibold text-[#7A5B10] text-right">
                              {isMine
                                ? 'Your Role'
                                : isClaimed
                                ? 'Locked'
                                : 'Open · Swipe or Tap'}
                            </span>
                          </div>

                          <h3 className="font-display text-xl sm:text-2xl font-bold text-ink-gold-halo leading-[1.16] text-balance">
                            {currentCard.title}
                          </h3>
                          <p className="font-display italic text-sm sm:text-base text-[#8C6411] font-semibold mt-1">
                            {currentCard.epithet}
                          </p>

                          <div className="my-3 h-px w-36 bg-gradient-to-r from-[#D4AF37] via-[#9E781E]/65 to-transparent" />

                          <p className="text-xs sm:text-[13.5px] text-[#1F2925] leading-relaxed">
                            {currentCard.publicBio}
                          </p>
                        </div>

                        <div className="pt-3 mt-4 border-t border-[#D4AF37]/40 space-y-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
                            <span className="text-[#6B5A33] font-medium shrink-0">
                              Yellow Accent
                            </span>
                            <span className="font-semibold text-[#0D2B22] text-right">
                              {currentCard.accentPiece}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-[#0D2B22] font-medium pt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <RotateCw className="w-3.5 h-3.5 text-[#9E781E] shrink-0" />
                              <span>Tap card to flip for outfit guide</span>
                            </span>
                            <span className="font-mono-tabular text-[#6B5A33] shrink-0">
                              {safeIndex + 1}/{deckCards.length}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* CARD BACK: Manila Outfit Guide & Rumor Dossier */}
                    <div className="flip-face flip-face-back rounded-3xl bg-gradient-to-b from-[#11372B] via-[#0D2B22] to-[#081A14] frame-gold-card p-3 sm:p-3.5 flex flex-col overflow-hidden">
                      <div className="relative z-10 flex items-center justify-between gap-2 px-2 pt-0.5 pb-2 text-xs">
                        <span className="font-display italic text-[#F4DC82] font-semibold">
                          Outfit Guide &amp; Dossier
                        </span>
                        <span className="font-mono-tabular text-[#FAF6EC]/80 shrink-0">
                          No. {currentCard.number}
                        </span>
                      </div>

                      <div className="relative z-10 flex-1 rounded-2xl ivory-flyer-band text-[#141917] p-4 sm:p-5 flex flex-col justify-between min-h-[370px] sm:min-h-[395px]">
                        <div className="space-y-3">
                          <div>
                            <h3 className="font-display text-lg sm:text-xl font-bold text-[#0D2B22] leading-tight">
                              {currentCard.title}
                            </h3>
                            <p className="text-xs text-[#6B5A33] italic mt-1 leading-snug">
                              “{currentCard.supperClubRumor}”
                            </p>
                          </div>

                          <div>
                            <p className="flex items-center gap-1.5 text-xs font-bold text-[#0D2B22] mb-1.5">
                              <Shirt className="w-3.5 h-3.5 text-[#9E781E] shrink-0" />
                              <span>Ida Claire Outfit Tips</span>
                            </p>
                            <ul className="space-y-1.5 text-xs text-[#1F2925] leading-snug">
                              {currentCard.outfitTips.map((tip) => (
                                <li key={tip} className="flex items-start gap-1.5">
                                  <span aria-hidden="true" className="text-[#9E781E] font-bold shrink-0">
                                    •
                                  </span>
                                  <span>{tip}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="rounded-xl bg-[#0D2B22] text-[#FAF6EC] p-3 border border-[#D4AF37]/65">
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#F5B800]">
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                              <span>Secret Motive Hidden Until Party Night</span>
                            </p>
                            <p className="text-[11px] text-[#FAF6EC]/82 mt-1 leading-relaxed">
                              Your confidential motive &amp; clue envelope stay sealed until 6:30 PM at Ida Claire.
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 mt-3 border-t border-[#D4AF37]/35 flex flex-wrap items-center justify-between gap-2 text-xs text-[#0D2B22] font-medium">
                          <span className="inline-flex items-center gap-1">
                            <RotateCw className="w-3.5 h-3.5 text-[#9E781E] shrink-0" />
                            <span>Tap to flip front</span>
                          </span>
                          <span className="text-[#7A5B10] truncate max-w-[180px]">
                            {isClaimed && currentClaim
                              ? `Claimed by ${currentClaim.claimedByName}`
                              : 'Open'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Controls Below Active Manila Card */}
                <div className="mt-3.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFlip(currentCard.id)}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#0B221B] border border-[#D4AF37]/45 text-[#F4DC82] hover:border-[#F5B800] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>{isFlipped ? 'Show Front' : 'Outfit Guide'}</span>
                  </button>

                  {isMine ? (
                    <button
                      type="button"
                      disabled={busyCharacterId !== null}
                      onClick={onReleaseMyCharacter}
                      className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl border border-[#F5B800] bg-[#133B2F] text-[#F5B800] hover:bg-[#194c3d] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Unlock className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {isBusy ? 'Updating…' : 'Your Role (Release)'}
                      </span>
                    </button>
                  ) : isClaimed && isHostAdmin ? (
                    <button
                      type="button"
                      disabled={busyCharacterId !== null}
                      onClick={() => onAdminUnlockCharacter(currentCard.id)}
                      className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl border border-[#F5B800]/65 bg-[#1B1709] text-[#FFF8C4] hover:border-[#FFF8C4] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Unlock className="w-3.5 h-3.5 shrink-0 text-[#F5B800]" />
                      <span className="truncate">
                        {isBusy ? 'Unlocking…' : `Host Unlock (${currentClaim?.claimedByName})`}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isClaimed || !canClaimRoles || busyCharacterId !== null}
                      onClick={() => onClaimCharacter(currentCard)}
                      className={`flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                        isClaimed
                          ? 'bg-[#193028] text-[#FAF6EC]/45 cursor-not-allowed border border-[#D4AF37]/20'
                          : !canClaimRoles
                          ? 'bg-[#193028] text-[#D8CFAF]/75 cursor-not-allowed border border-[#D4AF37]/30'
                          : 'btn-gold-flashy cursor-pointer active:scale-[0.98]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {isBusy
                          ? 'Locking in Firestore…'
                          : isClaimed
                          ? `Locked by ${currentClaim?.claimedByName}`
                          : !canClaimRoles
                          ? 'RSVP Yes First to Claim'
                          : activeRsvp?.claimedCharacterId
                          ? 'Switch to This Role'
                          : 'Claim This Role'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Desktop Right Arrow */}
            <button
              type="button"
              onClick={() => goToIndex(safeIndex + 1)}
              disabled={safeIndex >= deckCards.length - 1}
              aria-label="Next card"
              className="hidden md:inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#0B221B]/95 border border-[#D4AF37]/50 text-[#F4DC82] hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-30 transition-all shrink-0 cursor-pointer shadow-lg"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Quick Jump Thumbnail Dots / Pills across the Active Pool */}
          <div className="mt-5 w-full max-w-2xl">
            <p className="text-[11px] text-center text-[#D8CFAF]/70 mb-2">
              Tap a case number below or swipe the card left/right
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {deckCards.map((c, idx) => {
                const cClaim = claimsMap[c.id];
                const isActive = idx === safeIndex;
                const isCardMine = Boolean(
                  cClaim && activeRsvp && cClaim.claimedByGuestId === activeRsvp.guestId
                );
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    title={`${c.title}${cClaim ? ` — Claimed by ${cClaim.claimedByName}` : ' — Open'}`}
                    className={`px-2 py-1 rounded-lg font-mono-tabular text-[11px] font-semibold transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-[#F5B800] text-[#060908] border-[#FFF8C4] scale-105 shadow-[0_0_10px_rgba(245,184,0,0.45)]'
                        : isCardMine
                        ? 'bg-[#133B2F] text-[#F5B800] border-[#F5B800]/80'
                        : cClaim
                        ? 'bg-[#060908]/80 text-[#D8CFAF]/45 border-[#D4AF37]/20 line-through'
                        : 'bg-[#0B221B]/85 text-[#FFF8C4]/85 border-[#D4AF37]/35 hover:border-[#F5B800]'
                    }`}
                  >
                    #{c.number}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
