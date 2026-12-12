import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { findMysteryCharacter, type CharacterPool, type MysteryCharacter } from '../data/mysteryCharacters';

export const EVENT_ID = 'whitney-36-candles-2027';

export const BOOTSTRAPPED_HOST_EMAILS = [
  'twcheesecakebites@gmail.com',
  'collegefootballplayoffs56@gmail.com',
] as const;

export type AttendingStatus = 'yes' | 'no' | 'maybe';

export interface RoleClaimRecord {
  characterId: string;
  characterTitle: string;
  pool: CharacterPool;
  status: 'claimed' | 'available';
  claimedByName: string;
  claimedByGuestId: string;
  claimHash: string;
  releaseProof?: string;
  claimedAt?: unknown;
  updatedAt?: unknown;
}

export interface RsvpRecord {
  guestId: string;
  eventId: string;
  fullName: string;
  contact: string;
  attending: AttendingStatus;
  guestCount: number;
  plusOneName?: string;
  dressCodeConfirmed: boolean;
  rolePreference: string;
  dietaryNotes?: string;
  claimedCharacterId?: string;
  claimedCharacterTitle?: string;
  claimHash: string;
  releaseProof?: string;
  ownerUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GuestSession {
  guestId: string;
  fullName: string;
  contact: string;
  normalizedContact: string;
}

const LOCAL_SESSION_KEY = 'whitney_36_candles_guest_session_v1';

export function isHostAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return BOOTSTRAPPED_HOST_EMAILS.includes(
    email.trim().toLowerCase() as (typeof BOOTSTRAPPED_HOST_EMAILS)[number]
  );
}

export function normalizeContact(contact: string): string {
  const trimmed = contact.trim().toLowerCase();
  if (trimmed.includes('@')) {
    return trimmed.replace(/\s+/g, '');
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 7) {
    if (digits.length === 11 && digits.startsWith('1')) {
      return digits.slice(1);
    }
    return digits;
  }
  return trimmed.replace(/\s+/g, '');
}

// Pure JS fallback SHA-256 (FIPS 180-4) in case browser runs outside crypto.subtle secure context
function sha256FallbackHex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

export async function sha256Hex(value: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(value);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fall back to deterministic JS SHA-256
  }
  return sha256FallbackHex(value);
}

export async function deriveGuestCredentials(contact: string): Promise<{
  normalizedContact: string;
  guestId: string;
  rsvpToken: string;
  rsvpClaimHash: string;
}> {
  const normalizedContact = normalizeContact(contact);
  const contactDigest = await sha256Hex(`guest:${EVENT_ID}:${normalizedContact}`);
  const guestId = `g_${contactDigest.slice(0, 40)}`;
  const rsvpToken = await sha256Hex(`rsvp-token:${EVENT_ID}:${normalizedContact}:${guestId}`);
  const rsvpClaimHash = await sha256Hex(rsvpToken);
  return { normalizedContact, guestId, rsvpToken, rsvpClaimHash };
}

export async function deriveRoleProofPair(
  normalizedContact: string,
  guestId: string,
  characterId: string
): Promise<{ roleToken: string; roleClaimHash: string }> {
  const roleToken = await sha256Hex(
    `role-token:${EVENT_ID}:${normalizedContact}:${guestId}:${characterId}`
  );
  const roleClaimHash = await sha256Hex(roleToken);
  return { roleToken, roleClaimHash };
}

export function loadSavedGuestSession(): GuestSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestSession>;
    if (
      typeof parsed.guestId === 'string' &&
      /^g_[a-f0-9]{40}$/.test(parsed.guestId) &&
      typeof parsed.fullName === 'string' &&
      typeof parsed.contact === 'string' &&
      typeof parsed.normalizedContact === 'string'
    ) {
      return {
        guestId: parsed.guestId,
        fullName: parsed.fullName,
        contact: parsed.contact,
        normalizedContact: parsed.normalizedContact,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveGuestSession(session: GuestSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.localStorage.removeItem(LOCAL_SESSION_KEY);
    } else {
      window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

export function subscribeRoleClaims(
  onUpdate: (claimsMap: Record<string, RoleClaimRecord>) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'roleClaims';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const nextMap: Record<string, RoleClaimRecord> = {};
      for (const docSnap of snapshot.docs) {
        const data = docSnap.data() as RoleClaimRecord;
        if (data.status === 'claimed') {
          nextMap[docSnap.id] = data;
        }
      }
      onUpdate(nextMap);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export async function ensureTrentAthleticDirectorSeed(): Promise<void> {
  const charId = 'athletic-director-coach';
  const character = findMysteryCharacter(charId);
  if (!character) return;

  const roleRef = doc(db, 'roleClaims', charId);
  try {
    const snap = await getDoc(roleRef);
    if (snap.exists()) return;

    const lockHash = await sha256Hex(`host-initial-lock:${EVENT_ID}:${charId}:trent-white`);
    await setDoc(roleRef, {
      characterId: character.id,
      characterTitle: character.title,
      pool: character.pool,
      status: 'claimed',
      claimedByName: 'Trent White',
      claimedByGuestId: 'host-seed-trent-white',
      claimHash: lockHash,
      claimedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-fatal if another client wrote it concurrently or rules disallow duplicate create
    const msg = error instanceof Error ? error.message : String(error);
    if (!msg.includes('already-exists')) {
      console.warn('Role seed notice:', msg);
    }
  }
}

export async function lookupGuestRsvpByContact(contact: string): Promise<{
  guestId: string;
  normalizedContact: string;
  rsvp: RsvpRecord | null;
}> {
  const creds = await deriveGuestCredentials(contact);
  const rsvpRef = doc(db, 'rsvps', creds.guestId);
  try {
    const snap = await getDoc(rsvpRef);
    return {
      guestId: creds.guestId,
      normalizedContact: creds.normalizedContact,
      rsvp: snap.exists() ? (snap.data() as RsvpRecord) : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `rsvps/${creds.guestId}`);
  }
}

export interface SubmitRsvpInput {
  fullName: string;
  contact: string;
  attending: AttendingStatus;
  guestCount: number;
  plusOneName?: string;
  dressCodeConfirmed: boolean;
  rolePreference: string;
  dietaryNotes?: string;
  ownerUid?: string | null;
}

export async function upsertGuestRsvp(input: SubmitRsvpInput): Promise<{
  session: GuestSession;
  rsvp: RsvpRecord;
}> {
  const fullName = input.fullName.trim().slice(0, 80);
  const contact = input.contact.trim().slice(0, 120);
  if (fullName.length < 2) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (contact.length < 3) {
    throw new Error('Please enter your phone number or email.');
  }

  const { normalizedContact, guestId, rsvpToken, rsvpClaimHash } =
    await deriveGuestCredentials(contact);
  const rsvpRef = doc(db, 'rsvps', guestId);
  const guestCount =
    input.attending === 'no'
      ? 0
      : Math.max(1, Math.min(10, Math.round(Number(input.guestCount) || 1)));
  const plusOneName =
    input.attending !== 'no' && guestCount > 1
      ? (input.plusOneName || '').trim().slice(0, 80)
      : '';
  const dietaryNotes = (input.dietaryNotes || '').trim().slice(0, 300);
  const rolePreference = (input.rolePreference || 'browse').trim().slice(0, 64);

  try {
    let savedCharacterId = '';
    let savedCharacterTitle = '';

    await runTransaction(db, async (tx) => {
      const existingSnap = await tx.get(rsvpRef);
      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as RsvpRecord;
        const oldCharId = existingData.claimedCharacterId || '';
        const shouldReleaseOldChar = Boolean(oldCharId && input.attending !== 'yes');
        const oldRoleRef = shouldReleaseOldChar ? doc(db, 'roleClaims', oldCharId) : null;
        const oldRoleSnap = oldRoleRef ? await tx.get(oldRoleRef) : null;

        if (shouldReleaseOldChar && oldRoleRef && oldRoleSnap?.exists()) {
          const oldRoleData = oldRoleSnap.data() as RoleClaimRecord;
          if (oldRoleData.status === 'claimed' && oldRoleData.claimedByGuestId === guestId) {
            const { roleToken } = await deriveRoleProofPair(
              normalizedContact,
              guestId,
              oldCharId
            );
            tx.update(oldRoleRef, {
              status: 'available',
              claimedByName: '',
              claimedByGuestId: '',
              claimHash: '',
              releaseProof: roleToken,
              updatedAt: serverTimestamp(),
            });
          }
          savedCharacterId = '';
          savedCharacterTitle = '';
        } else {
          savedCharacterId = existingData.claimedCharacterId || '';
          savedCharacterTitle = existingData.claimedCharacterTitle || '';
        }

        tx.update(rsvpRef, {
          fullName,
          contact,
          attending: input.attending,
          guestCount,
          plusOneName,
          dressCodeConfirmed: Boolean(input.dressCodeConfirmed),
          rolePreference,
          dietaryNotes,
          claimedCharacterId: savedCharacterId,
          claimedCharacterTitle: savedCharacterTitle,
          releaseProof: rsvpToken,
          updatedAt: serverTimestamp(),
        });
      } else {
        const newDoc: Record<string, unknown> = {
          guestId,
          eventId: EVENT_ID,
          fullName,
          contact,
          attending: input.attending,
          guestCount,
          plusOneName,
          dressCodeConfirmed: Boolean(input.dressCodeConfirmed),
          rolePreference,
          dietaryNotes,
          claimedCharacterId: '',
          claimedCharacterTitle: '',
          claimHash: rsvpClaimHash,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.ownerUid) {
          newDoc.ownerUid = input.ownerUid;
        }
        tx.set(rsvpRef, newDoc);
      }
    });

    const latestSnap = await getDoc(rsvpRef);
    const saved = latestSnap.data() as RsvpRecord;
    const session: GuestSession = {
      guestId,
      fullName: saved.fullName,
      contact: saved.contact,
      normalizedContact,
    };
    saveGuestSession(session);
    return { session, rsvp: saved };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rsvps/${guestId}`);
  }
}

export async function claimCharacterInFirestore(params: {
  rsvp: RsvpRecord;
  normalizedContact: string;
  character: MysteryCharacter;
  isAdmin?: boolean;
}): Promise<{ ok: boolean; message: string }> {
  const { rsvp, normalizedContact, character, isAdmin = false } = params;
  if (rsvp.attending !== 'yes') {
    return {
      ok: false,
      message: 'Set your RSVP to Attending (Yes) before claiming a suspect or investigator role.',
    };
  }
  if (rsvp.claimedCharacterId === character.id) {
    return {
      ok: true,
      message: `You already hold ${character.title}.`,
    };
  }

  const { rsvpToken } = await deriveGuestCredentials(normalizedContact);
  const newProof = await deriveRoleProofPair(normalizedContact, rsvp.guestId, character.id);
  const oldCharId = rsvp.claimedCharacterId || '';
  const oldProof = oldCharId
    ? await deriveRoleProofPair(normalizedContact, rsvp.guestId, oldCharId)
    : null;

  const targetRef = doc(db, 'roleClaims', character.id);
  const rsvpRef = doc(db, 'rsvps', rsvp.guestId);
  const oldRef = oldCharId ? doc(db, 'roleClaims', oldCharId) : null;

  try {
    const result = await runTransaction(db, async (tx) => {
      // Phase 1: ALL reads before any writes
      const targetSnap = await tx.get(targetRef);
      const rsvpSnap = await tx.get(rsvpRef);
      const oldSnap = oldRef ? await tx.get(oldRef) : null;

      if (!rsvpSnap.exists()) {
        return { ok: false, message: 'Submit your RSVP first to claim a role.' };
      }

      if (targetSnap.exists()) {
        const targetData = targetSnap.data() as RoleClaimRecord;
        if (
          targetData.status === 'claimed' &&
          targetData.claimedByGuestId !== rsvp.guestId &&
          !isAdmin
        ) {
          return {
            ok: false,
            message: `${character.title} was just claimed by ${targetData.claimedByName}. Pick another open role!`,
          };
        }
      }

      // Phase 2: Atomic writes
      if (oldRef && oldSnap?.exists() && oldProof) {
        const oldData = oldSnap.data() as RoleClaimRecord;
        if (
          oldData.status === 'claimed' &&
          (oldData.claimedByGuestId === rsvp.guestId || isAdmin)
        ) {
          tx.update(oldRef, {
            status: 'available',
            claimedByName: '',
            claimedByGuestId: '',
            claimHash: '',
            releaseProof: oldProof.roleToken,
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (!targetSnap.exists()) {
        tx.set(targetRef, {
          characterId: character.id,
          characterTitle: character.title,
          pool: character.pool,
          status: 'claimed',
          claimedByName: rsvp.fullName,
          claimedByGuestId: rsvp.guestId,
          claimHash: newProof.roleClaimHash,
          claimedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(targetRef, {
          characterTitle: character.title,
          pool: character.pool,
          status: 'claimed',
          claimedByName: rsvp.fullName,
          claimedByGuestId: rsvp.guestId,
          claimHash: newProof.roleClaimHash,
          releaseProof: '',
          claimedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      tx.update(rsvpRef, {
        claimedCharacterId: character.id,
        claimedCharacterTitle: character.title,
        releaseProof: rsvpToken,
        updatedAt: serverTimestamp(),
      });

      return {
        ok: true,
        message: `Sealed! ${character.title} is now locked in for ${rsvp.fullName} across all guests.`,
      };
    });

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `roleClaims/${character.id}`);
  }
}

export async function releaseCharacterInFirestore(params: {
  rsvp: RsvpRecord;
  normalizedContact: string;
}): Promise<{ ok: boolean; message: string }> {
  const { rsvp, normalizedContact } = params;
  const charId = rsvp.claimedCharacterId;
  if (!charId) {
    return { ok: false, message: 'No role claimed yet.' };
  }

  const { rsvpToken } = await deriveGuestCredentials(normalizedContact);
  const { roleToken } = await deriveRoleProofPair(normalizedContact, rsvp.guestId, charId);

  const roleRef = doc(db, 'roleClaims', charId);
  const rsvpRef = doc(db, 'rsvps', rsvp.guestId);

  try {
    await runTransaction(db, async (tx) => {
      const roleSnap = await tx.get(roleRef);
      const rsvpSnap = await tx.get(rsvpRef);

      if (roleSnap.exists()) {
        const roleData = roleSnap.data() as RoleClaimRecord;
        if (roleData.status === 'claimed' && roleData.claimedByGuestId === rsvp.guestId) {
          tx.update(roleRef, {
            status: 'available',
            claimedByName: '',
            claimedByGuestId: '',
            claimHash: '',
            releaseProof: roleToken,
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (rsvpSnap.exists()) {
        tx.update(rsvpRef, {
          claimedCharacterId: '',
          claimedCharacterTitle: '',
          releaseProof: rsvpToken,
          updatedAt: serverTimestamp(),
        });
      }
    });

    return { ok: true, message: 'Role released back to the open roster.' };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `roleClaims/${charId}`);
  }
}

// Host Admin Helpers (Protected by Google Sign-In + isAdmin() in firestore.rules)
export function subscribeAllRsvpsForAdmin(
  onUpdate: (rsvps: RsvpRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'rsvps';
  const q = query(collection(db, path), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as RsvpRecord);
      list.sort((a, b) => a.fullName.localeCompare(b.fullName));
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export async function adminUnlockCharacter(characterId: string): Promise<void> {
  const roleRef = doc(db, 'roleClaims', characterId);
  try {
    await runTransaction(db, async (tx) => {
      const roleSnap = await tx.get(roleRef);
      if (!roleSnap.exists()) return;
      const roleData = roleSnap.data() as RoleClaimRecord;
      const ownerGuestId = roleData.claimedByGuestId;
      const ownerRef =
        ownerGuestId && ownerGuestId.startsWith('g_') ? doc(db, 'rsvps', ownerGuestId) : null;
      const ownerSnap = ownerRef ? await tx.get(ownerRef) : null;

      tx.update(roleRef, {
        status: 'available',
        claimedByName: '',
        claimedByGuestId: '',
        claimHash: '',
        releaseProof: '',
        updatedAt: serverTimestamp(),
      });

      if (ownerRef && ownerSnap?.exists()) {
        tx.update(ownerRef, {
          claimedCharacterId: '',
          claimedCharacterTitle: '',
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `roleClaims/${characterId}`);
  }
}

export async function adminReassignGuestRole(
  guest: RsvpRecord,
  newCharacterId: string
): Promise<void> {
  const targetCharacter = newCharacterId ? findMysteryCharacter(newCharacterId) : undefined;
  const rsvpRef = doc(db, 'rsvps', guest.guestId);
  const oldCharId = guest.claimedCharacterId || '';

  if (oldCharId === newCharacterId) return;

  let precomputedClaimHash = '';
  if (targetCharacter) {
    const creds = await deriveGuestCredentials(guest.contact);
    const roleProof = await deriveRoleProofPair(
      creds.normalizedContact,
      guest.guestId,
      targetCharacter.id
    );
    precomputedClaimHash = roleProof.roleClaimHash;
  }

  try {
    await runTransaction(db, async (tx) => {
      const rsvpSnap = await tx.get(rsvpRef);
      if (!rsvpSnap.exists()) return;

      const oldRef = oldCharId ? doc(db, 'roleClaims', oldCharId) : null;
      const oldSnap = oldRef ? await tx.get(oldRef) : null;

      const targetRef = targetCharacter ? doc(db, 'roleClaims', targetCharacter.id) : null;
      const targetSnap = targetRef ? await tx.get(targetRef) : null;

      let displacedGuestRef = null;
      let displacedGuestSnap = null;
      if (targetSnap?.exists()) {
        const targetData = targetSnap.data() as RoleClaimRecord;
        if (
          targetData.status === 'claimed' &&
          targetData.claimedByGuestId &&
          targetData.claimedByGuestId.startsWith('g_') &&
          targetData.claimedByGuestId !== guest.guestId
        ) {
          displacedGuestRef = doc(db, 'rsvps', targetData.claimedByGuestId);
          displacedGuestSnap = await tx.get(displacedGuestRef);
        }
      }

      if (oldRef && oldSnap?.exists()) {
        const oldData = oldSnap.data() as RoleClaimRecord;
        if (oldData.claimedByGuestId === guest.guestId) {
          tx.update(oldRef, {
            status: 'available',
            claimedByName: '',
            claimedByGuestId: '',
            claimHash: '',
            releaseProof: '',
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (displacedGuestRef && displacedGuestSnap?.exists()) {
        tx.update(displacedGuestRef, {
          claimedCharacterId: '',
          claimedCharacterTitle: '',
          updatedAt: serverTimestamp(),
        });
      }

      if (targetCharacter && targetRef) {
        if (!targetSnap?.exists()) {
          tx.set(targetRef, {
            characterId: targetCharacter.id,
            characterTitle: targetCharacter.title,
            pool: targetCharacter.pool,
            status: 'claimed',
            claimedByName: guest.fullName,
            claimedByGuestId: guest.guestId,
            claimHash: precomputedClaimHash,
            claimedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.update(targetRef, {
            characterTitle: targetCharacter.title,
            pool: targetCharacter.pool,
            status: 'claimed',
            claimedByName: guest.fullName,
            claimedByGuestId: guest.guestId,
            claimHash: precomputedClaimHash,
            releaseProof: '',
            claimedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.update(rsvpRef, {
        claimedCharacterId: targetCharacter ? targetCharacter.id : '',
        claimedCharacterTitle: targetCharacter ? targetCharacter.title : '',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rsvps/${guest.guestId}`);
  }
}

export async function adminDeleteGuestRsvp(guest: RsvpRecord): Promise<void> {
  const rsvpRef = doc(db, 'rsvps', guest.guestId);
  try {
    if (guest.claimedCharacterId) {
      await adminUnlockCharacter(guest.claimedCharacterId);
    }
    await deleteDoc(rsvpRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rsvps/${guest.guestId}`);
  }
}
