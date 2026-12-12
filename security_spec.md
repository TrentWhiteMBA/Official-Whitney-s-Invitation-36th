# Security Specification (Phase 0 TDD)

## Data Invariants
1. **Default Deny**: Any unmatched Firestore path is denied for both read and write.
2. **Event Metadata Integrity**: `/events/{eventId}` is readable by ID for flyer/RSVP display, but only verified Host admins (`isAdmin()`) may create, update, or delete event metadata, with strict `maxLength`, `pattern`, and server `request.time` timestamp validation.
3. **Public Draft Board Without PII (`/roleClaims/{characterId}`)**: Contains strictly character availability (`status`: `'claimed' | 'available'`), public suspect title/pool, display name (`claimedByName`), opaque `claimedByGuestId`, and SHA-256 `claimHash`—zero phone numbers, emails, or dietary notes. Creating/claiming an available slot checks `status == 'available'` atomically; releasing a claimed slot requires either `isAdmin()` or a `releaseProof` whose SHA-256 hash matches `existing().claimHash`.
4. **PII Isolation on RSVPs (`/rsvps/{rsvpId}`)**: Guest RSVP documents contain PII (`fullName`, `contact`, `dietaryNotes`). `allow list` is strictly restricted to verified Host admins (`isAdmin()`). Individual guest reads (`get`) and writes require an unguessable SHA-256 `guestId` (`g_<40-hex>`), and guest updates require a matching `releaseProof` hash (or `isAdmin()`) with immutable `guestId`, `eventId`, `claimHash`, and `createdAt`.
5. **Role Escalation Prevention (`/admins/{adminId}`)**: Never writable by standard guests; readable only by the matching admin or verified bootstrapped Host admins (`twcheesecakebites@gmail.com` / `collegefootballplayoffs56@gmail.com` with `email_verified == true`).

## Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated write to `/events/whitney-36-candles-2027`
2. Non-admin authenticated guest updating `/events/whitney-36-candles-2027`
3. Unauthenticated `list` scraping on `/rsvps`
4. Non-hex or guessable custom ID read/create on `/rsvps/guest123`
5. Identity spoofing on `/roleClaims` releasing another guest's claimed character with wrong `releaseProof`
6. Overwriting an already-claimed `/roleClaims/{characterId}` (`status == 'claimed'`) directly via `create` or non-admin `update`
7. Shadow/ghost field injection (`{ ..., isVerified: true, role: 'admin' }`) on `/rsvps` or `/roleClaims`
8. Oversized string DoS (`fullName` > 80 chars, `dietaryNotes` > 300 chars, or invalid character ID)
9. Unverified email (`request.auth.token.email_verified == false`) attempting Host Admin access
10. Orphaned RSVP referencing invalid `eventId` (`!= 'whitney-36-candles-2027'`)
11. Timestamp forgery (`createdAt` or `updatedAt` != `request.time`) or immutable `createdAt`/`guestId` mutation on update
12. Privilege escalation write to `/admins/{uid}` by non-bootstrapped user
