import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  LogIn,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { MYSTERY_CHARACTERS } from '../data/mysteryCharacters';
import {
  adminDeleteGuestRsvp,
  adminReassignGuestRole,
  adminUnlockCharacter,
  isHostAdminEmail,
  subscribeAllRsvpsForAdmin,
  upsertGuestRsvp,
  type AttendingStatus,
  type RoleClaimRecord,
  type RsvpRecord,
} from '../services/rsvpFirestore';

interface HostAdminPanelProps {
  claimsMap: Record<string, RoleClaimRecord>;
  onFeedback: (msg: string) => void;
}

function csvEscape(value: string): string {
  const clean = value.replace(/\r?\n/g, ' ').trim();
  if (clean.includes(',') || clean.includes('"')) {
    return `"${clean.replace(/"/g, '""')}"`;
  }
  return clean;
}

export const HostAdminPanel: React.FC<HostAdminPanelProps> = ({
  claimsMap,
  onFeedback,
}) => {
  const { user, authReady, signIn, signOut } = useFirebase();
  const [rsvps, setRsvps] = useState<RsvpRecord[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedRoster, setCopiedRoster] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const [manualName, setManualName] = useState('');
  const [manualContact, setManualContact] = useState('');
  const [manualAttending, setManualAttending] = useState<AttendingStatus>('yes');
  const [manualCountInput, setManualCountInput] = useState('1');
  const [manualDietary, setManualDietary] = useState('');

  const isHost = Boolean(user && isHostAdminEmail(user.email));

  useEffect(() => {
    if (!authReady || !isHost) {
      setRsvps([]);
      return;
    }

    const unsubscribe = subscribeAllRsvpsForAdmin(
      (list) => setRsvps(list),
      (err) => {
        onFeedback(`Host list sync issue: ${err.message}`);
      }
    );
    return unsubscribe;
  }, [authReady, isHost, onFeedback]);

  if (!authReady) {
    return (
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#060908]/80 p-8 text-center text-sm text-[#D8CFAF]">
        Verifying Host session…
      </div>
    );
  }

  if (!user || !isHost) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-[#D4AF37]/45 bg-[#0D2B22]/75 p-6 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-full border border-[#F5B800]/60 bg-[#060908] flex items-center justify-center">
          <ShieldCheck className="w-6 h-6 text-[#F5B800]" />
        </div>
        <div className="space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#D4AF37] font-semibold">
            Host Admin · Trent White
          </p>
          <h2 className="font-display text-xl font-bold text-[#FFF8C4]">
            Sign In to Manage Guest Roster
          </h2>
          <p className="text-xs sm:text-sm text-[#D8CFAF] leading-relaxed">
            Guest contacts and dietary notes are private. Sign in with Trent’s Host Google account to view all RSVPs, reassign or unlock suspect roles, and export rosters.
          </p>
          {user && !isHost && (
            <p className="text-xs text-amber-300 bg-amber-950/60 border border-amber-500/40 rounded-xl px-3 py-2">
              Signed in as {user.email}. Please switch to the Host admin Google account.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => void signIn()}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908] text-xs sm:text-sm font-bold cursor-pointer hover:brightness-110"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In with Google</span>
          </button>
          {user && (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/40 text-xs font-medium text-[#FFF8C4] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const attendingGuests = rsvps.filter((r) => r.attending === 'yes');
  const totalHeadcount = attendingGuests.reduce((sum, r) => sum + (r.guestCount || 1), 0);
  const claimedCount = Object.keys(claimsMap).length;

  const handleCopyRoster = () => {
    const lines = [
      '36 Candles & A Cold Case — Live Roster',
      `Total RSVPs: ${rsvps.length} | Attending Headcount: ${totalHeadcount} | Claimed Roles: ${claimedCount}/35`,
      '',
      ...rsvps.map(
        (r) =>
          `${r.fullName} (${r.contact}) — ${r.attending.toUpperCase()} · Party: ${r.guestCount}${
            r.claimedCharacterTitle ? ` · Role: ${r.claimedCharacterTitle}` : ' · No Role Yet'
          }${r.dietaryNotes ? ` · Notes: ${r.dietaryNotes}` : ''}`
      ),
    ].join('\n');

    void navigator.clipboard?.writeText(lines).then(() => {
      setCopiedRoster(true);
      window.setTimeout(() => setCopiedRoster(false), 2200);
    });
  };

  const handleExportCsv = () => {
    const header = [
      'Full Name',
      'Contact',
      'Attending',
      'Party Size',
      'Plus One',
      'Claimed Role',
      'Dress Code Confirmed',
      'Dietary Notes',
    ].join(',');
    const rows = rsvps.map((r) =>
      [
        csvEscape(r.fullName),
        csvEscape(r.contact),
        csvEscape(r.attending),
        String(r.guestCount),
        csvEscape(r.plusOneName || ''),
        csvEscape(r.claimedCharacterTitle || ''),
        r.dressCodeConfirmed ? 'Yes' : 'No',
        csvEscape(r.dietaryNotes || ''),
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'whitney-36-candles-rsvps.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleAddManualGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('manual-add');
    try {
      const parsedCount =
        manualAttending === 'no'
          ? 0
          : Math.max(1, Math.min(10, parseInt(manualCountInput, 10) || 1));
      await upsertGuestRsvp({
        fullName: manualName,
        contact: manualContact,
        attending: manualAttending,
        guestCount: parsedCount,
        dressCodeConfirmed: true,
        rolePreference: 'browse',
        dietaryNotes: manualDietary,
      });
      setManualName('');
      setManualContact('');
      setManualCountInput('1');
      setManualDietary('');
      setShowAddForm(false);
      onFeedback('Guest added to Firestore roster.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Unable to add guest.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Admin Top Bar */}
      <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#0D2B22]/75 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#F5B800] font-semibold">
            Host Control Room · {user.email}
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#FFF8C4]">
            Live Firestore Guest &amp; Role Roster
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl border border-[#D4AF37]/40 bg-[#060908]/75 text-xs font-medium text-[#FFF8C4] hover:border-[#F5B800] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 text-[#F5B800]" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#D4AF37]/30 bg-[#060908]/80 p-3.5">
          <p className="text-[11px] text-[#D4AF37] uppercase tracking-wider">RSVPs Logged</p>
          <p className="font-mono-tabular text-2xl font-bold text-[#FFF8C4]">{rsvps.length}</p>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/30 bg-[#060908]/80 p-3.5">
          <p className="text-[11px] text-[#D4AF37] uppercase tracking-wider">Attending Headcount</p>
          <p className="font-mono-tabular text-2xl font-bold text-[#FFF8C4]">{totalHeadcount}</p>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/30 bg-[#060908]/80 p-3.5">
          <p className="text-[11px] text-[#D4AF37] uppercase tracking-wider">Roles Claimed</p>
          <p className="font-mono-tabular text-2xl font-bold text-[#FFF8C4]">{claimedCount} / 35</p>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/30 bg-[#060908]/80 p-3.5">
          <p className="text-[11px] text-[#D4AF37] uppercase tracking-wider">Open Roles</p>
          <p className="font-mono-tabular text-2xl font-bold text-emerald-300">{35 - claimedCount}</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908] text-xs font-bold cursor-pointer hover:brightness-110"
        >
          <Plus className="w-4 h-4" />
          <span>Add Guest Manually</span>
        </button>

        <button
          type="button"
          onClick={handleCopyRoster}
          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl border border-[#D4AF37]/35 bg-[#0D2B22]/75 text-xs font-semibold text-[#FFF8C4] hover:border-[#F5B800] cursor-pointer"
        >
          {copiedRoster ? (
            <>
              <Check className="w-4 h-4 text-[#F5B800]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 text-[#F5B800]" />
              <span>Copy Roster</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl border border-[#D4AF37]/35 bg-[#0D2B22]/75 text-xs font-semibold text-[#FFF8C4] hover:border-[#F5B800] cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#F5B800]" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Add Guest Form */}
      {showAddForm && (
        <form
          onSubmit={(e) => void handleAddManualGuest(e)}
          className="rounded-2xl border border-[#D4AF37]/40 bg-[#0B1E17]/85 p-4 space-y-3"
        >
          <h3 className="font-display text-base font-bold text-[#FFF8C4]">
            Add Guest to Live Roster
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Guest Full Name"
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#060908] text-sm text-[#FFF8C4] placeholder:text-[#D8CFAF]/45"
            />
            <input
              type="text"
              required
              value={manualContact}
              onChange={(e) => setManualContact(e.target.value)}
              placeholder="Phone or Email"
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#060908] text-sm text-[#FFF8C4] placeholder:text-[#D8CFAF]/45"
            />
            <select
              value={manualAttending}
              onChange={(e) => {
                const next = e.target.value as AttendingStatus;
                setManualAttending(next);
                if (next === 'no') setManualCountInput('0');
                else if ((parseInt(manualCountInput, 10) || 0) < 1) setManualCountInput('1');
              }}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#060908] text-sm text-[#FFF8C4]"
            >
              <option value="yes">Attending: Yes</option>
              <option value="maybe">Attending: Maybe</option>
              <option value="no">Attending: No</option>
            </select>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              value={manualCountInput}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                if (!digits) {
                  setManualCountInput('');
                  return;
                }
                const num = parseInt(digits, 10);
                setManualCountInput(num > 10 ? '10' : digits);
              }}
              onBlur={() => {
                const parsed = parseInt(manualCountInput, 10);
                if (manualAttending === 'no') {
                  setManualCountInput('0');
                } else if (!parsed || parsed < 1) {
                  setManualCountInput('1');
                } else if (parsed > 10) {
                  setManualCountInput('10');
                } else {
                  setManualCountInput(String(parsed));
                }
              }}
              placeholder="Party Size (1–10)"
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#060908] text-sm text-[#FFF8C4]"
            />
          </div>
          <input
            type="text"
            value={manualDietary}
            onChange={(e) => setManualDietary(e.target.value)}
            placeholder="Dietary notes (optional)"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D4AF37]/35 bg-[#060908] text-sm text-[#FFF8C4] placeholder:text-[#D8CFAF]/45"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl border border-[#D4AF37]/30 text-xs text-[#D8CFAF] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === 'manual-add'}
              className="px-4 py-2 rounded-xl bg-[#F5B800] text-[#060908] text-xs font-bold cursor-pointer"
            >
              {busyId === 'manual-add' ? 'Saving…' : 'Save Guest'}
            </button>
          </div>
        </form>
      )}

      {/* Active Role Claims Quick Unlock */}
      {claimedCount > 0 && (
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#060908]/75 p-4 space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            Claimed Roles Quick Controls ({claimedCount})
          </h3>
          <div className="flex flex-wrap gap-2">
            {Object.values(claimsMap).map((claim) => (
              <div
                key={claim.characterId}
                className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#0D2B22]/65 px-3 py-1.5 text-xs"
              >
                <span className="text-[#FFF8C4] font-semibold">{claim.characterTitle}</span>
                <span className="text-[#D8CFAF]">({claim.claimedByName})</span>
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => {
                    setBusyId(claim.characterId);
                    void adminUnlockCharacter(claim.characterId)
                      .then(() => onFeedback(`Unlocked ${claim.characterTitle}.`))
                      .finally(() => setBusyId(null));
                  }}
                  title={`Unlock ${claim.characterTitle}`}
                  className="text-[#F5B800] hover:text-[#FFF8C4] cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Guest Table / Cards */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
          <Users className="w-4 h-4" />
          <span>Guest Submissions ({rsvps.length})</span>
        </div>

        {rsvps.length === 0 ? (
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#060908]/70 p-6 text-center text-sm text-[#D8CFAF]">
            No guest RSVPs submitted in Firestore yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {rsvps.map((guest) => (
              <div
                key={guest.guestId}
                className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1E17]/75 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display text-base font-bold text-[#FFF8C4]">
                      {guest.fullName}
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                        guest.attending === 'yes'
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                          : guest.attending === 'maybe'
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                          : 'bg-rose-500/20 text-rose-200 border border-rose-400/35'
                      }`}
                    >
                      {guest.attending}
                    </span>
                    <span className="text-xs text-[#D8CFAF] font-mono-tabular">
                      Party: {guest.guestCount}
                    </span>
                  </div>
                  <p className="text-xs text-[#D4AF37]">
                    Contact: <span className="text-[#F5EFE0]">{guest.contact}</span>
                    {guest.plusOneName ? ` · +1: ${guest.plusOneName}` : ''}
                    {guest.dietaryNotes ? ` · Dietary: ${guest.dietaryNotes}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Assign role for ${guest.fullName}`}
                    value={guest.claimedCharacterId || ''}
                    disabled={busyId === guest.guestId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setBusyId(guest.guestId);
                      void adminReassignGuestRole(guest, nextId)
                        .then(() =>
                          onFeedback(
                            nextId
                              ? `Assigned role to ${guest.fullName}.`
                              : `Cleared role for ${guest.fullName}.`
                          )
                        )
                        .finally(() => setBusyId(null));
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#060908] text-xs text-[#FFF8C4]"
                  >
                    <option value="">— No Character Claimed —</option>
                    {MYSTERY_CHARACTERS.map((c) => {
                      const holder = claimsMap[c.id];
                      const holderSuffix =
                        holder && holder.claimedByGuestId !== guest.guestId
                          ? ` (Taken: ${holder.claimedByName})`
                          : '';
                      return (
                        <option key={c.id} value={c.id}>
                          #{c.number} {c.title}
                          {holderSuffix}
                        </option>
                      );
                    })}
                  </select>

                  <button
                    type="button"
                    disabled={busyId === guest.guestId}
                    onClick={() => {
                      setBusyId(guest.guestId);
                      void adminDeleteGuestRsvp(guest)
                        .then(() => onFeedback(`Removed ${guest.fullName} from roster.`))
                        .finally(() => setBusyId(null));
                    }}
                    title={`Delete ${guest.fullName}`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-rose-500/35 bg-rose-950/35 text-rose-200 hover:bg-rose-900/50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
