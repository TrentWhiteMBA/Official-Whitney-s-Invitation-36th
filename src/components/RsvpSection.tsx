import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import type { MysteryCharacter } from '../data/mysteryCharacters';
import {
  adminUnlockCharacter,
  claimCharacterInFirestore,
  ensureTrentAthleticDirectorSeed,
  isHostAdminEmail,
  loadSavedGuestSession,
  lookupGuestRsvpByContact,
  releaseCharacterInFirestore,
  saveGuestSession,
  subscribeRoleClaims,
  upsertGuestRsvp,
  type AttendingStatus,
  type GuestSession,
  type RoleClaimRecord,
  type RsvpRecord,
} from '../services/rsvpFirestore';
import { DraftHubBoard } from './DraftHubBoard';
import { HostAdminPanel } from './HostAdminPanel';
import { MusicCircleButton, type SoundtrackTrackMode } from './MusicCircleButton';

interface RsvpSectionProps {
  onBackToFlyer: () => void;
  onReturnToWelcome: () => void;
  isPlaying: boolean;
  trackMode: SoundtrackTrackMode;
  needsAudioUnlock: boolean;
  onToggleMusic: () => void;
}

type PortalTab = 'rsvp' | 'draft' | 'admin';

export const RsvpSection: React.FC<RsvpSectionProps> = ({
  onBackToFlyer,
  onReturnToWelcome,
  isPlaying,
  trackMode,
  needsAudioUnlock,
  onToggleMusic,
}) => {
  const { user, authReady } = useFirebase();
  const isHostAdmin = Boolean(user && isHostAdminEmail(user.email));

  const [activeTab, setActiveTab] = useState<PortalTab>('rsvp');
  const [claimsMap, setClaimsMap] = useState<Record<string, RoleClaimRecord>>({});
  const [claimsSynced, setClaimsSynced] = useState(false);

  const [session, setSession] = useState<GuestSession | null>(() => loadSavedGuestSession());
  const [activeRsvp, setActiveRsvp] = useState<RsvpRecord | null>(null);

  // Direct Name + Contact sign-in / RSVP form state
  const [fullName, setFullName] = useState(session?.fullName || '');
  const [contact, setContact] = useState(session?.contact || '');
  const [attending, setAttending] = useState<AttendingStatus>('yes');
  const [guestCountInput, setGuestCountInput] = useState('1');
  const [plusOneName, setPlusOneName] = useState('');
  const [dressCodeConfirmed, setDressCodeConfirmed] = useState(true);
  const [rolePreference, setRolePreference] = useState('suspect');
  const [dietaryNotes, setDietaryNotes] = useState('');

  const [lookingUp, setLookingUp] = useState(false);
  const [submittingRsvp, setSubmittingRsvp] = useState(false);
  const [busyCharacterId, setBusyCharacterId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const seededRef = useRef(false);

  // Hydrate saved guest session from Firestore on mount once auth settles
  useEffect(() => {
    if (!authReady) return;
    const saved = loadSavedGuestSession();
    if (!saved) return;

    let cancelled = false;
    void lookupGuestRsvpByContact(saved.contact)
      .then((res) => {
        if (cancelled) return;
        if (res.rsvp) {
          setActiveRsvp(res.rsvp);
          setFullName(res.rsvp.fullName);
          setContact(res.rsvp.contact);
          setAttending(res.rsvp.attending);
          setGuestCountInput(
            String(res.rsvp.attending === 'no' ? 0 : Math.max(1, res.rsvp.guestCount || 1))
          );
          setPlusOneName(res.rsvp.plusOneName || '');
          setDressCodeConfirmed(res.rsvp.dressCodeConfirmed);
          setRolePreference(res.rsvp.rolePreference || 'suspect');
          setDietaryNotes(res.rsvp.dietaryNotes || '');
        }
      })
      .catch(() => {
        // Ignore transient lookup error on initial mount
      });

    return () => {
      cancelled = true;
    };
  }, [authReady]);

  // Subscribe to real-time 35-character roleClaims in Firestore + seed Trent's Athletic Director once
  useEffect(() => {
    if (!authReady) return;
    if (!seededRef.current) {
      seededRef.current = true;
      void ensureTrentAthleticDirectorSeed();
    }

    const unsubscribe = subscribeRoleClaims(
      (nextMap) => {
        setClaimsMap(nextMap);
        setClaimsSynced(true);
      },
      (err) => {
        setStatusMessage(`Live sync error: ${err.message}`);
      }
    );

    return unsubscribe;
  }, [authReady]);

  // Keep activeRsvp's claimed role synced with real-time claimsMap changes (e.g. if Host Admin reassigns)
  useEffect(() => {
    if (!activeRsvp) return;
    const heldEntry = Object.values(claimsMap).find(
      (c) => c.claimedByGuestId === activeRsvp.guestId
    );
    const liveCharId = heldEntry?.characterId || '';
    const liveCharTitle = heldEntry?.characterTitle || '';
    if (
      claimsSynced &&
      (activeRsvp.claimedCharacterId || '') !== liveCharId
    ) {
      setActiveRsvp((prev) =>
        prev
          ? {
              ...prev,
              claimedCharacterId: liveCharId,
              claimedCharacterTitle: liveCharTitle,
            }
          : prev
      );
    }
  }, [activeRsvp, claimsMap, claimsSynced]);

  const claimedCount = Object.keys(claimsMap).length;

  const handleDirectSignInLookup = useCallback(async () => {
    const cleanContact = contact.trim();
    const cleanName = fullName.trim();
    if (cleanName.length < 2 || cleanContact.length < 3) {
      setStatusMessage('Enter both your Full Name and Phone or Email to sign in.');
      return;
    }

    setLookingUp(true);
    setStatusMessage(null);
    try {
      const result = await lookupGuestRsvpByContact(cleanContact);
      if (result.rsvp) {
        const nextSession: GuestSession = {
          guestId: result.guestId,
          fullName: result.rsvp.fullName,
          contact: result.rsvp.contact,
          normalizedContact: result.normalizedContact,
        };
        saveGuestSession(nextSession);
        setSession(nextSession);
        setActiveRsvp(result.rsvp);
        setFullName(result.rsvp.fullName);
        setContact(result.rsvp.contact);
        setAttending(result.rsvp.attending);
        setGuestCountInput(
          String(result.rsvp.attending === 'no' ? 0 : Math.max(1, result.rsvp.guestCount || 1))
        );
        setPlusOneName(result.rsvp.plusOneName || '');
        setDressCodeConfirmed(result.rsvp.dressCodeConfirmed);
        setRolePreference(result.rsvp.rolePreference || 'suspect');
        setDietaryNotes(result.rsvp.dietaryNotes || '');
        setStatusMessage(
          `Welcome back, ${result.rsvp.fullName}! Your dossier is synced from Firestore.`
        );
      } else {
        setStatusMessage(
          `Ready for ${cleanName}! Complete the attendance fields below and tap "Save RSVP & Enter Draft Hub".`
        );
      }
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Unable to look up RSVP right now.'
      );
    } finally {
      setLookingUp(false);
    }
  }, [contact, fullName]);

  const handleSubmitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRsvp(true);
    setStatusMessage(null);
    try {
      const normalizedGuestCount =
        attending === 'no'
          ? 0
          : Math.max(1, Math.min(10, parseInt(guestCountInput, 10) || 1));
      setGuestCountInput(String(normalizedGuestCount));

      const { session: savedSession, rsvp } = await upsertGuestRsvp({
        fullName,
        contact,
        attending,
        guestCount: normalizedGuestCount,
        plusOneName,
        dressCodeConfirmed,
        rolePreference,
        dietaryNotes,
        ownerUid: user?.uid ?? null,
      });

      setSession(savedSession);
      setActiveRsvp(rsvp);

      if (attending === 'yes') {
        setStatusMessage(
          `RSVP saved for ${rsvp.fullName}! Pick your suspect or investigator role below.`
        );
        setActiveTab('draft');
      } else {
        setStatusMessage(`Thank you, ${rsvp.fullName} — your RSVP has been saved to Firestore.`);
      }
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Could not save RSVP to Firestore.'
      );
    } finally {
      setSubmittingRsvp(false);
    }
  };

  const handleSwitchGuest = () => {
    saveGuestSession(null);
    setSession(null);
    setActiveRsvp(null);
    setFullName('');
    setContact('');
    setAttending('yes');
    setGuestCountInput('1');
    setPlusOneName('');
    setDietaryNotes('');
    setStatusMessage('Signed out locally. Enter another Name & Contact to sign in.');
  };

  const handleClaimCharacter = async (character: MysteryCharacter) => {
    if (!activeRsvp || !session) {
      setActiveTab('rsvp');
      setStatusMessage('Please sign in with your Name & Contact and submit your RSVP first.');
      return;
    }
    setBusyCharacterId(character.id);
    setStatusMessage(null);
    try {
      const res = await claimCharacterInFirestore({
        rsvp: activeRsvp,
        normalizedContact: session.normalizedContact,
        character,
        isAdmin: isHostAdmin,
      });
      if (res.ok) {
        setActiveRsvp((prev) =>
          prev
            ? {
                ...prev,
                claimedCharacterId: character.id,
                claimedCharacterTitle: character.title,
              }
            : prev
        );
      }
      setStatusMessage(res.message);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Unable to lock in role. Please try again.'
      );
    } finally {
      setBusyCharacterId(null);
    }
  };

  const handleReleaseMyCharacter = async () => {
    if (!activeRsvp || !session || !activeRsvp.claimedCharacterId) return;
    setBusyCharacterId(activeRsvp.claimedCharacterId);
    setStatusMessage(null);
    try {
      const res = await releaseCharacterInFirestore({
        rsvp: activeRsvp,
        normalizedContact: session.normalizedContact,
      });
      if (res.ok) {
        setActiveRsvp((prev) =>
          prev
            ? {
                ...prev,
                claimedCharacterId: '',
                claimedCharacterTitle: '',
              }
            : prev
        );
      }
      setStatusMessage(res.message);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Unable to release role.'
      );
    } finally {
      setBusyCharacterId(null);
    }
  };

  const handleAdminUnlock = async (characterId: string) => {
    setBusyCharacterId(characterId);
    try {
      await adminUnlockCharacter(characterId);
      setStatusMessage('Role unlocked and returned to the open roster.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unlock failed.');
    } finally {
      setBusyCharacterId(null);
    }
  };

  return (
    <section
      aria-label="RSVP & 35-Character Draft Hub"
      className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-4 pb-10 flex flex-col min-h-screen"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-12">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReturnToWelcome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#d4af37] bg-[#0d281e] text-xs font-semibold text-[#fbf6e8] shadow-[0_4px_14px_rgba(0,0,0,0.45)] hover:text-[#f2d16b] hover:border-[#f2d16b] hover:bg-[#13382a] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f2d16b]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#f2d16b]" />
            <span>Welcome</span>
          </button>

          <button
            type="button"
            onClick={onBackToFlyer}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl border border-[#D4AF37]/45 bg-[#0D2B22]/90 text-xs sm:text-sm font-medium text-[#FFF8C4] hover:border-[#F5B800] hover:bg-[#11382C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
          >
            <ArrowLeft className="w-4 h-4 text-[#F5B800]" />
            <span>Back to Flyer</span>
          </button>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#060908]/85 px-3.5 py-2 text-xs text-[#FFF8C4]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono-tabular font-semibold">{claimedCount} / 35</span>
          <span className="text-[#D8CFAF]">Roles Live</span>
        </div>
      </div>

      {/* Main Dossier Portal Card with Music Circle Button + Golden Apple Crest */}
      <div className="relative flex-1 flex flex-col rounded-2xl border border-[#D4AF37]/65 bg-gradient-to-b from-[#0A1F18]/95 via-[#07120E]/97 to-[#060908] shadow-[0_28px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(245,184,0,0.14)] p-4 sm:p-7 pt-10 sm:pt-12">
        {/* Music Circle Control staged above the Golden Apple crest */}
        <div className="absolute -top-[70px] left-1/2 -translate-x-1/2 z-40">
          <MusicCircleButton
            isPlaying={isPlaying}
            trackMode={trackMode}
            needsUnlock={needsAudioUnlock}
            onToggle={onToggleMusic}
          />
        </div>

        {/* Animated Golden Apple Crest anchored on the Portal Top Border */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 -translate-y-[52%] z-30">
          <div
            aria-hidden="true"
            className="animate-gold-pulse absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-radial from-[#FFF8C4]/75 via-[#F5B800]/35 to-transparent blur-md"
          />
          <span
            aria-hidden="true"
            className="stardust-dot"
            style={{ top: '4px', left: '16px', animationDelay: '0s' }}
          />
          <span
            aria-hidden="true"
            className="stardust-dot"
            style={{ top: '2px', right: '18px', animationDelay: '0.9s' }}
          />
          <svg
            width="136"
            height="56"
            viewBox="0 0 180 76"
            aria-hidden="true"
            className="relative drop-shadow-[0_5px_12px_rgba(0,0,0,0.65)] animate-float-apple"
          >
            <defs>
              <radialGradient id="portalAppleGold" cx="35%" cy="28%" r="68%">
                <stop offset="0%" stopColor="#FFFDE8" />
                <stop offset="28%" stopColor="#F5B800" />
                <stop offset="68%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#6B480A" />
              </radialGradient>
              <linearGradient id="portalAppleLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF8C4" />
                <stop offset="100%" stopColor="#A87A20" />
              </linearGradient>
            </defs>
            <g stroke="url(#portalAppleLeaf)" strokeWidth="1.9" fill="none" strokeLinecap="round">
              <path d="M 68 58 C 48 60, 32 52, 26 40 C 23 34, 30 29, 34 34 C 37 38, 34 42, 31 40" />
              <path d="M 112 58 C 132 60, 148 52, 154 40 C 157 34, 150 29, 146 34 C 143 38, 146 42, 149 40" />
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
              fill="url(#portalAppleLeaf)"
              stroke="#7D5611"
              strokeWidth="1"
            />
            <path
              d="M90 24 C81 18, 66 22, 65 38 C64 54, 76 68, 86 68 C88.5 68, 90 66.2, 90 66.2 C90 66.2, 91.5 68, 94 68 C104 68, 116 54, 115 38 C114 22, 99 18, 90 24 Z"
              fill="url(#portalAppleGold)"
              stroke="#734808"
              strokeWidth="1.3"
            />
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

        {/* Header & Navigation Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#D4AF37]/25">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
              Saturday, Feb 6, 2027 · 6:30 PM · Ida Claire, San Antonio
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FFF8C4] mt-0.5">
              RSVP &amp; 35-Character Draft Hub
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('rsvp')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'rsvp'
                  ? 'bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908]'
                  : 'border border-[#D4AF37]/35 bg-[#060908]/70 text-[#FFF8C4] hover:border-[#F5B800]'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>1. Guest Sign-In &amp; RSVP</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('draft')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'draft'
                  ? 'bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908]'
                  : 'border border-[#D4AF37]/35 bg-[#060908]/70 text-[#FFF8C4] hover:border-[#F5B800]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>2. Draft Hub ({claimedCount}/35)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908]'
                  : 'border border-[#D4AF37]/25 bg-[#060908]/60 text-[#D8CFAF] hover:border-[#F5B800] hover:text-[#FFF8C4]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Host Admin</span>
            </button>
          </div>
        </div>

        {/* Status Toast / Feedback */}
        {statusMessage && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-[#F5B800]/55 bg-[#113327]/90 px-4 py-3 text-xs sm:text-sm text-[#FFF8C4] flex items-center justify-between gap-3"
          >
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-xs text-[#F5B800] hover:underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Tab View */}
        <div className="mt-5 flex-1">
          {activeTab === 'rsvp' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Direct Name + Contact Sign-In & RSVP Form */}
              <form
                onSubmit={(e) => void handleSubmitRsvp(e)}
                className="lg:col-span-7 rounded-2xl border border-[#D4AF37]/35 bg-[#060908]/75 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#FFF8C4]">
                      Direct Guest Sign-In &amp; RSVP
                    </h2>
                    <p className="text-xs text-[#D8CFAF]">
                      Sign in with your Name &amp; Contact to submit your RSVP or resume a claimed role on any phone.
                    </p>
                  </div>
                  {activeRsvp && (
                    <button
                      type="button"
                      onClick={handleSwitchGuest}
                      className="text-xs text-[#F5B800] hover:underline cursor-pointer"
                    >
                      Switch Guest
                    </button>
                  )}
                </div>

                {/* Signed-in Dossier Indicator */}
                {activeRsvp && (
                  <div className="rounded-xl border border-emerald-400/40 bg-[#0D2B22]/75 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-[#FFF8C4]">
                      <UserCheck className="w-4 h-4 text-emerald-300" />
                      <span>
                        Signed in as <strong>{activeRsvp.fullName}</strong>
                        {activeRsvp.claimedCharacterTitle
                          ? ` · Role: ${activeRsvp.claimedCharacterTitle}`
                          : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('draft')}
                      className="font-bold text-[#F5B800] hover:underline cursor-pointer"
                    >
                      Open Draft Hub →
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#FFF8C4]">
                      Full Name *
                    </span>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Jordan Hayes"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#091410] text-sm text-[#FFF8C4] placeholder:text-[#D8CFAF]/45 focus:outline-none focus:border-[#F5B800]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#FFF8C4]">
                      Phone or Email *
                    </span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={120}
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                        placeholder="(210) 555-0199 or email"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#091410] text-sm text-[#FFF8C4] placeholder:text-[#D8CFAF]/45 focus:outline-none focus:border-[#F5B800]"
                      />
                      <button
                        type="button"
                        disabled={lookingUp}
                        onClick={() => void handleDirectSignInLookup()}
                        title="Look up an existing RSVP from another phone"
                        className="px-3 min-h-[44px] rounded-xl border border-[#D4AF37]/40 bg-[#0D2B22] text-xs font-semibold text-[#FFF8C4] hover:border-[#F5B800] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {lookingUp ? 'Checking…' : 'Sign In'}
                      </button>
                    </div>
                  </label>
                </div>

                {/* Attendance Selector */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#FFF8C4]">Will You Attend? *</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { val: 'yes', label: 'Yes — Solving!' },
                        { val: 'maybe', label: 'Maybe' },
                        { val: 'no', label: 'Can’t Make It' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => {
                          setAttending(opt.val);
                          if (opt.val === 'no') {
                            setGuestCountInput('0');
                          } else {
                            const currentVal = parseInt(guestCountInput, 10);
                            if (!currentVal || currentVal < 1) {
                              setGuestCountInput('1');
                            }
                          }
                        }}
                        className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          attending === opt.val
                            ? 'border-[#F5B800] bg-[#133B2F] text-[#FFF8C4] shadow-[0_0_16px_rgba(245,184,0,0.2)]'
                            : 'border-[#D4AF37]/25 bg-[#091410] text-[#D8CFAF] hover:border-[#D4AF37]/55'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {attending !== 'no' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="rsvp-party-size"
                          className="block text-xs font-semibold text-[#FFF8C4]"
                        >
                          Party Size (1–10)
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label="Decrease party size"
                            onClick={() => {
                              const current = parseInt(guestCountInput, 10) || 1;
                              setGuestCountInput(String(Math.max(1, current - 1)));
                            }}
                            className="w-11 min-h-[44px] rounded-xl border border-[#D4AF37]/35 bg-[#091410] text-base font-bold text-[#FFF8C4] hover:border-[#F5B800] cursor-pointer shrink-0"
                          >
                            −
                          </button>
                          <input
                            id="rsvp-party-size"
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={2}
                            value={guestCountInput}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                              if (!digits) {
                                setGuestCountInput('');
                                return;
                              }
                              const num = parseInt(digits, 10);
                              setGuestCountInput(num > 10 ? '10' : digits);
                            }}
                            onBlur={() => {
                              const parsed = parseInt(guestCountInput, 10);
                              if (!parsed || parsed < 1) {
                                setGuestCountInput('1');
                              } else if (parsed > 10) {
                                setGuestCountInput('10');
                              } else {
                                setGuestCountInput(String(parsed));
                              }
                            }}
                            placeholder="1"
                            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#091410] text-center font-mono-tabular text-sm text-[#FFF8C4] placeholder:text-[#D8CFAF]/45 focus:outline-none focus:border-[#F5B800]"
                          />
                          <button
                            type="button"
                            aria-label="Increase party size"
                            onClick={() => {
                              const current = parseInt(guestCountInput, 10) || 1;
                              setGuestCountInput(String(Math.min(10, current + 1)));
                            }}
                            className="w-11 min-h-[44px] rounded-xl border border-[#D4AF37]/35 bg-[#091410] text-base font-bold text-[#FFF8C4] hover:border-[#F5B800] cursor-pointer shrink-0"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-[#FFF8C4]">
                          Role Preference
                        </span>
                        <select
                          value={rolePreference}
                          onChange={(e) => setRolePreference(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#091410] text-sm text-[#FFF8C4] focus:outline-none focus:border-[#F5B800]"
                        >
                          <option value="suspect">Claim 1 of 15 Prime Suspects</option>
                          <option value="detective">Join 20 Investigators</option>
                          <option value="browse">Browse All 35 Roles</option>
                        </select>
                      </label>
                    </div>

                    {(parseInt(guestCountInput, 10) || 1) > 1 && (
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-[#FFF8C4]">
                          Guest / Plus-One Name(s)
                        </span>
                        <input
                          type="text"
                          maxLength={80}
                          value={plusOneName}
                          onChange={(e) => setPlusOneName(e.target.value)}
                          placeholder="Enter guest name(s)"
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#091410] text-sm text-[#FFF8C4] placeholder:text-[#D8CFAF]/45 focus:outline-none focus:border-[#F5B800]"
                        />
                      </label>
                    )}

                    <label className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/25 bg-[#091410] p-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dressCodeConfirmed}
                        onChange={(e) => setDressCodeConfirmed(e.target.checked)}
                        className="mt-0.5 accent-[#F5B800] w-4 h-4 shrink-0"
                      />
                      <span className="text-xs text-[#E6DEC2] leading-relaxed">
                        <strong className="text-[#FFF8C4]">Dress Code Confirmed:</strong> Vintage Southern Prep &amp; Faculty Chic — accented in yellow! (And I’ll keep the murder mystery confidential from Whitney!)
                      </span>
                    </label>
                  </>
                )}

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#FFF8C4]">
                    Dietary Notes (Optional)
                  </span>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={dietaryNotes}
                    onChange={(e) => setDietaryNotes(e.target.value)}
                    placeholder="Allergies, vegetarian, gluten-free, etc."
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#091410] text-sm text-[#FFF8C4] placeholder:text-[#D8CFAF]/45 focus:outline-none focus:border-[#F5B800]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={submittingRsvp}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908] text-sm font-bold shadow-[0_6px_22px_rgba(245,184,0,0.3)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {submittingRsvp
                      ? 'Saving to Firestore…'
                      : activeRsvp
                      ? 'Update RSVP & Open Draft Hub'
                      : 'Save RSVP & Enter Draft Hub'}
                  </span>
                </button>
              </form>

              {/* Right: Live Preview of Claimed Roles across All Phones */}
              <div className="lg:col-span-5 rounded-2xl border border-[#D4AF37]/35 bg-[#0B1E17]/75 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#F5B800] font-semibold">
                      Live Board Preview
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#FFF8C4]">
                      Recently Locked Roles ({claimedCount}/35)
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('draft')}
                    className="text-xs font-bold text-[#F5B800] hover:underline cursor-pointer"
                  >
                    Browse All →
                  </button>
                </div>

                {claimedCount === 0 ? (
                  <p className="text-xs text-[#D8CFAF] py-4">
                    Syncing live character board with Firestore…
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                    {Object.values(claimsMap).map((claim) => (
                      <div
                        key={claim.characterId}
                        className="rounded-xl border border-[#D4AF37]/25 bg-[#060908]/80 px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#FFF8C4] truncate">
                            {claim.characterTitle}
                          </p>
                          <p className="text-[11px] text-[#D4AF37]">
                            Claimed by <strong className="text-[#F5EFE0]">{claim.claimedByName}</strong>
                          </p>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-[#F5B800] shrink-0" />
                      </div>
                    ))}
                  </div>
                )}

                <div className="rounded-xl border border-[#D4AF37]/20 bg-[#060908]/60 p-3.5 text-xs text-[#D8CFAF] leading-relaxed">
                  Every claim and RSVP saves straight to <strong className="text-[#FFF8C4]">Cloud Firestore</strong>. When you lock a character on your phone, every guest sees it immediately—no duplicate roles and no lost data.
                </div>
              </div>
            </div>
          )}

          {activeTab === 'draft' && (
            <DraftHubBoard
              claimsMap={claimsMap}
              activeRsvp={activeRsvp}
              isHostAdmin={isHostAdmin}
              busyCharacterId={busyCharacterId}
              onClaimCharacter={(char) => void handleClaimCharacter(char)}
              onReleaseMyCharacter={() => void handleReleaseMyCharacter()}
              onAdminUnlockCharacter={(charId) => void handleAdminUnlock(charId)}
              onGoToRsvpForm={() => setActiveTab('rsvp')}
            />
          )}

          {activeTab === 'admin' && (
            <HostAdminPanel
              claimsMap={claimsMap}
              onFeedback={(msg) => setStatusMessage(msg)}
            />
          )}
        </div>
      </div>
    </section>
  );
};
