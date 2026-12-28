# SkyHouse — Task Ledger

Live Git evidence overrides this file if stale.

| Task | State | PR | Merge commit |
| --- | --- | --- | --- |
| `CART-UX-001` | CLOSED / MERGED | #40 | `400d5dc41726fa688828f657fc46631b1e20937e` |
| `ADMIN-ORDER-PACKING-UX-001` | CLOSED / MERGED | #41 | `0396ad59c0f9e0f6959c4e03eb6eee46ab281bdb` |
| `ADMIN-RESUME-HEALTH-ONLY-001` | CLOSED / RUNTIME VERIFIED | #45 | `0c2922cc55e1c9e33e87170d2c7716fcf487121e` |
| `MOBILE-PRODUCT-MODAL-UX-001` | CLOSED / RUNTIME VERIFIED | #47 | `80316bf5f5200e5ed6e7f9de2a6b66f7c9c3953f` |
| `ORDER-OPS-NOTIFY-008` | CLOSED / RUNTIME VERIFIED | #49 closeout | `554fe5d74a5a904483629570e26a1631339f1735` |
| `ORDER-CHECKOUT-UX-001` | CLOSED / MERGED | #50 | `d94162bdc80ff630f42bb7770822c4fbaa51e853` |
| `ORDER-PENDING-MERGE-001` | MERGED / SECURITY HARDENING REQUIRED | #51 | `78c653c133898886b30fbffbd533311ef785eac6` |
| `ORDER-PENDING-MERGE-SEC-001` | MERGED / RUNTIME ACCEPTANCE NOT REVERIFIED | #52 | `b99ce9c7004ddad3d3b77a277de4486670392023` |
| `ADMIN-FORM-ALIGNMENT-AUDIT-001` | MERGED / OWNER VISUAL NOT REVERIFIED | #53 | `e454dbd39722abed413a54876f96534e73065d20` |
| `INVENTORY-001` | MERGED / OWNER VISUAL PASS / LIVE PUBLIC STOCK VERIFIED / SQL RECHECK BLOCKED | #54 | `ce5535abdb44c1d00543e84ad53c28a35a3578a9` |
| `CUSTOMER-CRM-001` | SOURCE + LOCAL TESTS VERIFIED / OWNER VISUAL & MERGE GATE / NO PRODUCTION MIGRATION | [#55](https://github.com/onlysky17/SkyHouse/pull/55) | unmerged |

## Active task — 2026-12-28

`CUSTOMER-CRM-001`: approved scope implemented on `task/customer-crm-001`. Build, typecheck, isolated role/RLS SQL and fixture visuals passed; production SQL timed out, CRM schema not applied. Evidence: `_meta/customer-crm-001/validation.md`. Await Owner visual and explicit merge; separately authorize schema/exclusion activation.

## Historical INVENTORY-001 checkpoint — 2026-10-07 (superseded)

`INVENTORY-001`. PostgreSQL acceptance A-H, permissions, retries, atomic rollback and two-session concurrency verified locally; build/TypeScript passed. Public runtime verified with real catalog data and pre-migration NULL compatibility. Sky explicitly stated `Owner visual acceptance: PASS` on 2026-10-07; Owner visual gate satisfied. Agent-observed authenticated Admin coverage and production inventory runtime are not inferred from that statement. Inventory migration NOT applied to production. Evidence: `_meta/inventory-001/validation.md`. Stop at Owner merge gate.

PR #54: https://github.com/onlysky17/SkyHouse/pull/54, ready for review after Owner visual PASS. Implementation commit `422cc2f00c9a23db6a504587f41e919589e37c5e` and pre-acceptance documentation HEAD `fc5986efc3a4ed1e5ab61df942e03be8f51aa442` Vercel SUCCESS; actual preview application opens and reads 110 catalog cards without provider login. No merge instruction received.

Read-only live Supabase verification confirms PR #52 secure migration already applied; its prior SQL-application uncertainty is obsolete. Production end-to-end pending-merge acceptance remains separately unverified.

## Prior security task context (preserved history)

`ORDER-PENDING-MERGE-SEC-001`

Owner security rule A:
- same phone alone is insufficient
- merge requires the same browser/device secret
- secret is random and never stored server-side in plaintext
- different browser/device with the same phone must not modify an existing pending order

Historical note: hardening is now deployed, verified through schema/migration/RPC evidence. Runtime merge acceptance is not claimed by that verification.
