# SkyHouse — Project State

- Publication: draft PR [#55](https://github.com/onlysky17/SkyHouse/pull/55), open/unmerged; implementation commit `e7209a1949220ee687de7770fefa2a7c009f3a3f` Vercel SUCCESS/READY, [preview Admin](https://sky-house-hoj05k4rq-tiansky1917-7468s-projects.vercel.app/admin). This is deployment evidence only; CRM database and Owner visual/merge gates remain pending.
## Current checkpoint — 2026-12-28

- Live main/origin/main at bootstrap: `ce5535abdb44c1d00543e84ad53c28a35a3578a9` (PR #54 merged), Vercel production READY on exact SHA. Public production alias HTML HTTP 200. No open PR at bootstrap.
- INVENTORY-001: Owner visual PASS and merged. Historical local PostgreSQL A-H + concurrency remain verified from repository evidence. Prior chat reports deployed migration and controlled production SQL test cases; fresh public REST confirms product #51 (sort_order 12) still stock=8 kg; 110 visible products; anon orders/ledger denied. Live SQL/migration history recheck timed out; current ledger, exact migration history and authenticated workflow unverified. See `_meta/customer-crm-001/validation.md`. No production mutation in current task.
- Active Owner-authorized task: `CUSTOMER-CRM-001`, branch `task/customer-crm-001` from verified main, isolated cloud checkout. No original Windows WIP accessed or changed.
- Source implementation: customer identity by normalized phone, searchable history/count/spend, most frequent recorded delivery address, admin-only notes and explicit operator exclusion/activation gate. Source migration only; CRM not deployed in production (public REST 404).
- Build/typecheck, inventory/client helper tests, actual in-memory PostgreSQL role/RLS/aggregation test and fixture-only headless visual test passed. Actual authenticated preview visual, live SQL/advisors and Owner CRM visual/merge approval pending.
- Next: draft PR and Owner visual/merge gate. Schema/exclusion activation after separate Owner authorization, not part of this task's production scope.

## Historical checkpoint — 2026-10-07 (superseded)

- Live main / origin/main: `e454dbd39722abed413a54876f96534e73065d20`.
- PR #53 is MERGED at that actual merge commit, mergedAt `2026-10-07T03:20:04Z`; GitHub Vercel status SUCCESS. Its former merge gate is obsolete. Owner visual acceptance is not inferred from merge.
- Active task: `INVENTORY-001`; branch `task/inventory-001`.
- Worktree: `C:\Users\NHAT THIEN\.codex\worktrees\inventory-001\SkyHouse`.
- Original `D:\PRIVATE\APP\SkyHouse` checkout and its five unrelated continuity/rule edits are preserved.
- Implementation: nullable physical stock, low-stock filters, audited Admin adjustments, DB-transaction order accounting with row locks and unique movements, pending-merge product-ID validation, storefront stock limits. Existing form alignment is retained.
- Local PostgreSQL acceptance A-H, role/permission checks, atomic shortage rollback and real concurrent sessions passed. Build, TypeScript and strict checks for the two new TypeScript modules passed. No new dependencies.
- Actual storefront runtime uses 110 real production catalog rows; legacy/unmanaged compatibility and responsive cart were inspected without submitting an order. Sky explicitly accepted `Owner visual acceptance: PASS` on 2026-10-07 for INVENTORY-001 / PR #54. This satisfies the Owner visual gate; it does not establish production inventory runtime acceptance or independently observed authenticated Admin coverage.
- Migration `supabase/migrations/20261007_inventory_management.sql` is source-only, NOT applied to production. Existing products remain NULL/unmanaged until actual Owner counts are entered. No production test/order/stock mutations performed.
- PR #54: https://github.com/onlysky17/SkyHouse/pull/54, Owner visual PASS recorded; ready for review, waiting for explicit Sky merge instruction. Vercel SUCCESS on implementation `422cc2f00c9a23db6a504587f41e919589e37c5e` and pre-acceptance documentation HEAD `fc5986efc3a4ed1e5ab61df942e03be8f51aa442`; preview https://sky-house-ociw854ay-tiansky1917-7468s-projects.vercel.app/admin opens application login directly without provider login; storefront loads 110 real catalog cards. Evidence: `_meta/inventory-001/validation.md`. No merge authorized by visual PASS.

## Carried-forward security boundary

PR #52 implementation is merged. Read-only Supabase verification in INVENTORY-001 confirms migration `20261002093235 harden_pending_order_merge_key`, the hash column and secure seven-argument RPC are deployed; the phone-only RPC is absent. Previous "SQL application unknown" snapshots below are superseded. End-to-end production pending-merge acceptance is not inferred from schema presence or local tests.

## Historical checkpoint (2026-10-02; superseded by live state above)


Snapshot date: **2026-10-02**

Live repository/runtime evidence overrides this snapshot.

## Repository

- Repository: `onlysky17/SkyHouse`
- Known Owner local workspace: `D:\PRIVATE\APP\SkyHouse`
- Current canonical `main`: `78c653c133898886b30fbffbd533311ef785eac6`
- PR #51 is merged at that commit.
- No open PR existed when the current security-hardening task started.

## Recent runtime state

- Admin tab-resume jump: CLOSED / RUNTIME VERIFIED.
- Mobile product modal dismissal: CLOSED / RUNTIME VERIFIED.
- `ORDER-OPS-NOTIFY-008`: CLOSED / RUNTIME VERIFIED.
- `ORDER-CHECKOUT-UX-001`: CLOSED / MERGED via PR #50.
- `ORDER-PENDING-MERGE-001`: merged via PR #51, but production runtime acceptance is not complete.

## Production DB state

Migration `merge_pending_storefront_orders` was applied to production after PR #51 merged.

That first implementation matched pending orders using normalized phone only.

Owner selected security rule **A** before runtime acceptance:

- same normalized phone
- same random secret stored only in the customer's browser/device
- latest matching order is still `status = new`
- only then may a later checkout merge into that existing order

A different browser/device using the same phone must create a separate order.

## Current active task

`ORDER-PENDING-MERGE-SEC-001 — bind pending-order merge to same-browser secret`

Branch:

`task/order-pending-merge-sec-001`

Implemented on branch:

- storefront generates a 192-bit random merge token and stores it in localStorage
- token is sent only as RPC input; it is not put in URLs or order text
- DB stores only a SHA-256 hash of the token
- new secure RPC overload requires the token
- phone-only six-argument merge RPC is removed by migration
- legacy orders with no merge-key hash are never silently adopted
- old cached storefront builds safely fall back to create-only checkout when the removed RPC signature is unavailable
- canonical schema includes `customer_merge_key_hash`

## Deployment boundary

The secure migration is committed but **not yet applied to production**.

Do not runtime-test merge behavior until this hardening PR is merged and the migration is applied.
