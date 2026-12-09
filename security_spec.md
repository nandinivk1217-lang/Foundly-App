# Foundly Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation (`users`)**: User documents contain `email`. Only the authenticated user whose `uid` matches `{userId}` may `get`, `create`, or `update` their own profile. Listing `/users` is strictly forbidden. Passwords are never stored in Firestore.
2. **Item Ownership & Integrity (`items`)**: Only verified authenticated users may create item reports, and `ownerId` must equal `request.auth.uid`, `id` must match `{itemId}`, `status` must start as `'active'`, and timestamps must equal `request.time`. Only the owner may update or delete their item. Once `status` reaches `'recovered'`, the item report is locked against further edits.
3. **Claim Referential Integrity & Privacy (`claims`)**: Only verified authenticated users may create a claim, and only for an existing `'active'` `'found'` item in `/items/{itemId}` whose `ownerId` matches `itemOwnerId` and differs from `claimantId`. Claims always start `'Pending'` with empty `ownerResponseNote`. Only `claimantId` or `itemOwnerId` may `get` or `list` a claim. Only `itemOwnerId` may transition a `'Pending'` claim to `'Approved'` or `'Rejected'`, and terminal states (`'Approved'`, `'Rejected'`) cannot be mutated again.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Rejected)
1. **PII Cross-Read**: User B calls `getDoc(doc(db, 'users', 'userA'))` -> `PERMISSION_DENIED`.
2. **User List Scraping**: Any user calls `getDocs(collection(db, 'users'))` -> `PERMISSION_DENIED`.
3. **Shadow Role Field on User Create**: User A writes `{ uid: 'userA', name: 'Alice', email: 'a@uni.edu', isAdmin: true, createdAt, updatedAt }` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: User with `email_verified == false` attempts `setDoc` on `/items/item1` -> `PERMISSION_DENIED`.
5. **Owner Spoofing on Item Create**: User A creates `/items/item2` with `ownerId: 'userB'` -> `PERMISSION_DENIED`.
6. **Pre-Completed Item Create**: User A creates `/items/item3` with `status: 'recovered'` -> `PERMISSION_DENIED`.
7. **Client Timestamp Forgery**: User A creates `/items/item4` with `createdAt: new Date('2020-01-01')` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: User A writes `/items/invalid id with spaces!` -> `PERMISSION_DENIED`.
9. **Unauthorized Item Edit/Delete**: User B updates or deletes User A's `/items/item1` -> `PERMISSION_DENIED`.
10. **Self-Claim / Lost-Item Claim**: User A submits a claim on their own found item (`claimantId == itemOwnerId`), or submits a claim targeting a `'lost'` item -> `PERMISSION_DENIED`.
11. **Claimant Self-Approval**: Claimant updates `/claims/claim1` changing `status` to `'Approved'` -> `PERMISSION_DENIED`.
12. **Terminal State Re-Open / Third-Party Claim Read**: Item owner updates an already `'Approved'` claim back to `'Pending'`, or User C reads `/claims/claim1` -> `PERMISSION_DENIED`.
