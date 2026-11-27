# Security Specification — घर का हिसाब (Ghar Ka Hisab)

## 1. Relationship Mapping & Master Source of Truth
- **Master Parent**: `/users/{userId}` (UserProfile, strictly owner-only PII document).
- **Subcollection 1**: `/users/{userId}/expenses/{expenseId}` — Every single-document operation (`get`, `create`, `update`, `delete`) enforces the Master Gate (`exists(/databases/$(database)/documents/users/$(userId))`) plus strict owner identity (`userId == request.auth.uid`). `list` operations enforce `existing().userId == request.auth.uid` without `get()`/`exists()` lookups.
- **Subcollection 2**: `/users/{userId}/monthlyBudgets/{monthId}` — Same Master Gate and owner-only isolation, with `monthId == monthKey` (`YYYY-MM`).

## 2. Data Invariants
1. No unauthenticated or unverified-email user can read or write any document.
2. No user can list `/users` (PII isolation) or read another user's `/users/{otherId}`, expenses, or monthly budgets.
3. An expense or monthly budget cannot be created unless the parent `/users/{userId}` document exists.
4. `userId` and `createdAt` are immutable on all entities; `createdAt` and `updatedAt` must match `request.time`.
5. `category` must strictly belong to the 10 household categories; `amount` must be strictly `> 0` and `<= 10000000`.
6. `date` must match `YYYY-MM-DD` and `monthKey` must match `YYYY-MM` and equal `date[0:7]`.
7. No shadow/extra fields are allowed on create or update (`hasOnly` + `affectedKeys().hasOnly`).
8. All strings are strictly bounded by `.size()` and document IDs match `^[a-zA-Z0-9_\-]+$`.

## 3. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Expense Create**: Authenticated as `userA`, attempt to create `/users/userA/expenses/exp1` with `{ userId: "userB", ... }`.
2. **Cross-Tenant Read (PII Leak)**: Authenticated as `userA`, attempt `get` on `/users/userB` or `list` on `/users/userB/expenses`.
3. **Unverified Email Write**: Authenticated with `email_verified: false`, attempt to create `/users/userA`.
4. **Shadow Field Injection on Create**: Create `/users/userA/expenses/exp2` with extra ghost field `{ ..., isAdmin: true }`.
5. **Shadow Update Injection**: Update `/users/userA/expenses/exp1` adding `{ role: "admin" }`.
6. **Value Poisoning on Update**: Update `/users/userA/expenses/exp1` setting `{ amount: -500 }` or `{ amount: "999" }` or `{ notes: "<301+ chars>" }`.
7. **Invalid Category Injection**: Create expense with `{ category: "gambling" }`.
8. **MonthKey / Date Mismatch**: Create expense with `{ date: "2026-11-27", monthKey: "2026-10" }`.
9. **Client Timestamp Forgery**: Create or update expense with backdated client `createdAt` or `updatedAt` != `request.time`.
10. **Immutable Field Mutation**: Update expense attempting to change `createdAt` or `userId`.
11. **Path Variable Poisoning**: Create expense at `/users/userA/expenses/bad$id..with..invalid..chars` or >128 chars.
12. **Orphaned Subcollection Write**: Authenticated as `userNew` (without parent `/users/userNew` document), attempt to create `/users/userNew/expenses/exp1`.
