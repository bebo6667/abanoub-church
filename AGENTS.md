# Project Rules

- Keep AI generation in authenticated `*.functions.ts` handlers with server-verified role checks; keep reusable policy and link-building helpers pure and adjacent so permission and URL rules can be tested without provider calls.
- Authenticate database-triggered calls to public webhooks with a random token stored in a service-role-only table, because public API routes bypass site sign-in.
- Keep schedule service templates and per-deacon message composition in pure helpers, so event variants and recipient grouping can be tested without UI or database access.