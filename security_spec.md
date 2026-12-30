# Questline Security Specification

## 1. Data Invariants
- All user data lives under `/users/{userId}` and its subcollections (`characters`, `inventory`, `events`, `books`, `certificates`, `assignments`, `aiInsights`).
- No document may be read, listed, created, updated, or deleted by anyone other than the authenticated owner (`request.auth.uid == userId`).
- All write operations require `request.auth.token.email_verified == true`.
- Every document ID path variable must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations.
- Every document stores `ownerId == request.auth.uid`; `ownerId` and `createdAt` are immutable after creation.
- Timestamps (`createdAt`, `updatedAt`) must strictly match `request.time`.
- All strings have explicit `.size()` bounds and all arrays have explicit `.size()` bounds plus first-element type validation.
- No shadow fields are permitted on create (`hasAll` + `hasOnly`) or update (`diff(existing()).affectedKeys().hasOnly(...)`).
- No PII (email, phone, street address) is stored in Firestore documents.

## 2. The "Dirty Dozen" Malicious Payloads
1. **Cross-user read/list**: User B tries to list `/users/userA/characters`. -> `PERMISSION_DENIED`.
2. **Owner spoofing on create**: User A creates a character in `/users/userA/characters/c1` with `ownerId: "userB"`. -> `PERMISSION_DENIED`.
3. **Unverified email write**: User with `email_verified: false` attempts to create an inventory item. -> `PERMISSION_DENIED`.
4. **Shadow field injection**: User A creates a book with extra field `isAdmin: true`. -> `PERMISSION_DENIED`.
5. **Path ID poisoning**: User A writes to `/users/userA/events/bad id with spaces$$$` or a 200-char ID. -> `PERMISSION_DENIED`.
6. **Immutable field mutation**: User A updates an assignment and alters `createdAt` or `ownerId`. -> `PERMISSION_DENIED`.
7. **Timestamp forgery**: User A creates a certificate with a client-supplied future `createdAt`. -> `PERMISSION_DENIED`.
8. **Type poisoning on update**: User A updates `hpCurrent` to `"999"` or `weightKg` to `-10`. -> `PERMISSION_DENIED`.
9. **Oversized string DoW**: User A submits a 5,000-character `backstory` (exceeds 2,000 cap). -> `PERMISSION_DENIED`.
10. **Array flooding**: User A submits a character with 50 `skills` (exceeds 20 cap) or `[123]` (non-string element). -> `PERMISSION_DENIED`.
11. **Invalid enum state**: User A sets event `status` to `"super_secret"`. -> `PERMISSION_DENIED`.
12. **Date format injection**: User A creates an assignment with `dueDate: "tomorrow"`. -> `PERMISSION_DENIED`.
