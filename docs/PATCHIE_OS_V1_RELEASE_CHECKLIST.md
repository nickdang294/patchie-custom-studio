# PATCHIE OS v1 — Release gate
This is NOT ready for production.
- [x] Isolated preview route scaffold /admin/patchie-os
- [x] Pure inventory/order rules (no writes)
- [ ] Audit existing admin authorization and server-side role checks
- [ ] Design and test isolated staging database with inventory ledger, BOM, order idempotency and RLS
- [ ] Implement transaction-safe stock in / reserve / ship / cancel / return APIs
- [ ] Build forms and connect to staging APIs
- [ ] Connect Google Drive template references through secure server-side integration
- [ ] Implement image processing, job queue and approval workflow
- [ ] Run unit, integration, security and build tests
- [ ] Owner reviews preview
- [ ] Production approval (explicit)
No production migrations or deployments are authorized by this checklist.
