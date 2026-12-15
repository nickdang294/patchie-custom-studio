# PATCHIE OS v1 — Implementation Plan (No Production Changes)

Status: PLANNING / REVIEW. This branch must not be merged or deployed to production without owner approval.

## Confirmed architecture
- Existing Next.js website admin at /admin; extend it rather than replace customer storefront.
- Supabase remains source of truth for inventory, orders, and movement ledger.
- Google Drive holds raw patch/base images and approved reference templates.
- ChatGPT Plus is a human-invoked assistant; no direct ChatGPT-session API access from admin.
- No OpenAI API dependency for v1. Routine image work via Sharp/code; AI creative exceptions handled manually in ChatGPT.
- Shopee orders manually entered until an approved integration exists.

## Modules
1. Inventory: stock-in, stock adjustments, SKU lookup, movement history. Never overwrite opening stock. Use transactions and idempotency keys.
2. Orders: Shopee/social channels, external order ID deduplication, line items mapped to component SKUs, status history.
3. BOM/reservation: confirm reserves component quantities; ship consumes reserved quantities; cancel releases them; returns only restock inspected usable components. Prevent negative available stock.
4. Assets: Patch Input, Base Input, Shopee Templates, Social Templates, Campaign References, Brand Guidelines, Approved Templates. Templates and AI outputs go through Review before Publish.
5. Jobs: batch manifest, hash deduplication, QA checks, review queue, manual ChatGPT handoff. No background Drive watcher until explicitly implemented.
6. Dashboard: stock alerts, pending orders, awaiting-review assets, jobs/errors, audit trail.

## Security and rollout
- Inspect current auth/authorization and schema before coding.
- All inventory/order writes server-side with role checks, RLS and transaction-safe operations.
- Never expose service-role credentials to client.
- Use a feature branch and preview environment; test against non-production data.
- No migrations against live Supabase, no inventory edits, no customer-site modifications, no production deployment without approval.
- First milestone: UI wireframes + schema/migration proposal + test plan; second: preview prototype; third: owner signoff.

## Acceptance criteria
- Stock-in records quantity and source with immutable audit history.
- Same external order cannot decrement stock twice.
- Made-to-order combinations decrement constituent patch/base SKUs, not fictitious finished stock.
- Cancel/reversal and return rules are deterministic and audited.
- Template-driven Shopee/social asset generation works without OpenAI API for standard layouts.
- All generated assets require explicit approval before publication.
