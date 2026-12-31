# Security Specification — Ratings & Confidential Developer Feedback

## 1. Data Invariants
1. Every document in `/ratings/{userId}` MUST belong strictly to `request.auth.uid == userId` with a verified email (`email_verified == true`).
2. Rating `stars` MUST be an integer in `[1, 5]`. No `email`, phone, or PII is stored inside `/ratings/{userId}`.
3. `/publicStats/ratings` can ONLY be created or updated inside the same atomic transaction/batch that writes `/ratings/{request.auth.uid}`, verified via `existsAfter`/`getAfter`, so `totalCount` and `sumStars` can never be forged.
4. Every document in `/feedback/{feedbackId}` MUST be created by a verified user with `userId == request.auth.uid`, initial `status == 'new'`, empty `developerReply == ''`, and `replyEmail` either `''` or strictly equal to `request.auth.token.email`.
5. Only the message sender (`resource.data.userId == request.auth.uid`) or the verified developer admin (`email_verified == true && email == 'ajromya@gmail.com'` or doc in `/admins/{uid}`) may read/list a feedback document. No third user can ever read another user's private message.
6. Regular users CANNOT update `status`, `developerReply`, `userId`, or `createdAt` on `/feedback/{feedbackId}`. Only the developer admin can change `status` and `developerReply`.
7. All timestamps (`createdAt`, `updatedAt`) MUST equal `request.time`. No client-supplied timestamps accepted.
8. All string fields enforce explicit `.size()` bounds matching `firebase-blueprint.json` verbatim. All document IDs enforce `isValidId()`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated rating write**: `{}` to `/ratings/user1` with `auth == null`.
2. **Rating spoofing another user**: `auth.uid = 'attacker'`, write to `/ratings/victim` with `userId: 'victim'`.
3. **Out-of-range star rating**: `{ stars: 99, ... }` to `/ratings/u1`.
4. **Shadow field on rating**: `{ userId: 'u1', stars: 5, ..., isAdmin: true }`.
5. **Fake timestamp on rating**: `{ createdAt: '2020-01-01T00:00:00Z', ... }`.
6. **Direct stats poisoning**: update `/publicStats/ratings` to `{ totalCount: 9999, sumStars: 49995 }` without updating `/ratings/{uid}`.
7. **Unverified email admin spoof**: `auth.token = { email: 'ajromya@gmail.com', email_verified: false }` attempting `list /feedback`.
8. **Cross-user private feedback read**: `auth.uid = 'userB'` calling `get /feedback/msgOfUserA`.
9. **Blanket feedback list**: `auth.uid = 'userB'` calling `list /feedback` without `where('userId', '==', 'userB')`.
10. **Forged reply email in feedback**: `auth.token.email = 'a@x.com'`, creating `/feedback/f1` with `replyEmail: 'victim@y.com'`.
11. **Self-set developer reply / status on create**: creating `/feedback/f1` with `status: 'replied', developerReply: 'fake'`.
12. **User mutating feedback status or huge body**: `auth.uid = 'sender'` updating `status: 'archived'` or creating `message` with `2500` chars.
